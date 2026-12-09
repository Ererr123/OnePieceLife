/**
 * Growth (docs/design/15-growth.md): regimens, momentum, teachers, fights
 * scaled by the opponent, the progress effect, and the pace they add up to.
 */
import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { parseEventMarkdown } from '../content/markdown';
import { blockedReason, doActivity } from '../engine/activities';
import { applyEffects } from '../engine/effects';
import {
  combatRating,
  fightCeiling,
  growFromFight,
  momentumAfterMiss,
  momentumBonus,
  opponentFactor,
  powerTier,
  STREET_DANGER,
  streetFight,
  winChance,
} from '../engine/growth';
import { advance, emptyStats, setAction, setTeacher } from '../engine/life';
import { Rng } from '../engine/rng';
import { migrateGame, validateSave } from '../engine/save';
import { levelForXp, trainingWall } from '../engine/stats';
import { INITIAL_META } from '../engine/meta';
import type { ActivityId, GameState, StatKey } from '../engine/types';
import { asV9, EMPTY_CONTENT, freshLife, playMonth } from './fixtures';

const alloc = (o: Partial<Record<StatKey, number>> = {}) => ({ ...emptyStats(), ...o });
/** A life set up with `fn` (immer recipe). */
const life = (fn: (d: GameState) => unknown, over = {}) => produce(freshLife(over), (d) => void fn(d));
/** Runs one activity on a draft copy and returns the result. */
const run = (s: GameState, id: ActivityId, seed = 1) => produce(s, (d) => void doActivity(d, new Rng(seed), id));

describe('training regimens', () => {
  it('train their own score in full and a second at half', () => {
    const s = life((d) => (d.character.morale = 50));
    const after = run(s, 'train_strength').character.training;
    expect(after.strength).toBeGreaterThan(0);
    expect(after.endurance).toBeGreaterThan(0);
    expect(after.endurance).toBeLessThan(after.strength);
    expect(after.agility).toBe(0);
  });

  it('build momentum month after month, and lose one step for a missed month', () => {
    expect([0, 2, 3, 5, 6, 11, 12, 40].map(momentumBonus)).toEqual([0, 0, 0.1, 0.1, 0.2, 0.2, 0.3, 0.3]);
    expect([40, 12, 11, 6, 5, 3, 2].map(momentumAfterMiss)).toEqual([6, 6, 3, 3, 0, 0, 0]);
    let s = freshLife();
    for (let i = 0; i < 7; i++) s = playMonth(s, EMPTY_CONTENT, 'train_strength', 'live');
    expect(s.character.momentum.strength).toBe(7);
    expect(s.character.momentum.agility).toBe(0);
    s = playMonth(s, EMPTY_CONTENT, 'live');
    expect(s.character.momentum.strength).toBe(3);
  });

  it('give more with momentum and when inspired', () => {
    const base = life((d) => (d.character.morale = 50));
    const steady = produce(base, (d) => void (d.character.momentum.strength = 12));
    const inspired = produce(base, (d) => void (d.character.morale = 90));
    const progress = (s: GameState) => run(s, 'train_strength', 7).character.training.strength;
    expect(progress(steady)).toBeGreaterThan(progress(base));
    expect(progress(inspired)).toBeGreaterThanOrEqual(progress(base));
  });

  it('work builds the body a little', () => {
    const s = life((d) => (d.character.age = 16));
    const after = run(s, 'work').character.training;
    expect(after.strength + after.endurance).toBeGreaterThan(0);
  });
});

describe('teachers', () => {
  it("a dojo doesn't change your drills: what it gives you is people to spar with", () => {
    const own = life((d) => (d.character.morale = 50));
    const dojo = produce(own, (d) => void (d.character.teacher = 'dojo'));
    expect(run(dojo, 'train_strength').character.training.strength).toBe(run(own, 'train_strength').character.training.strength);
    expect(blockedReason(own.character, 'spar')).not.toBeNull();
    expect(blockedReason(dojo.character, 'spar')).toBeNull();
  });

  it('sparring needs a teacher', () => {
    const s = freshLife();
    expect(setAction(s, 'spar')).toBe(s);
    const joined = setTeacher(s, 'dojo');
    expect(joined.character.teacher).toBe('dojo');
    expect(setAction(joined, 'spar').action).toBe('spar');
  });

  it('a dojo is free; masters and legends come through people, not a button', () => {
    const joined = setTeacher(freshLife(), 'dojo');
    expect(joined.character.teacher).toBe('dojo');
    expect(joined.character.berries).toBe(freshLife().character.berries);
    expect(setTeacher(freshLife(), 'master')).toEqual(freshLife());
  });
});

describe('fights', () => {
  it('teach by how strong the opponent is', () => {
    expect(opponentFactor(-20)).toBe(0);
    expect(opponentFactor(-15)).toBe(0);
    expect(opponentFactor(-10)).toBeCloseTo(0.3);
    expect(opponentFactor(-5)).toBe(1);
    expect(opponentFactor(0)).toBe(2);
    expect(opponentFactor(2.5)).toBe(2.5);
    expect(opponentFactor(10)).toBe(4);
    expect(opponentFactor(30)).toBe(4);
    expect(winChance(0)).toBeCloseTo(0.5);
    expect(winChance(10)).toBeLessThan(winChance(0));
    expect(winChance(-40)).toBe(0.95);
  });

  it('give nothing against the far weaker', () => {
    const s = life((d) => (d.character.xp = 0));
    const after = produce(s, (d) => void growFromFight(d, combatRating(d.character) - 20, 'battle'));
    expect(after.character.training).toEqual(s.character.training);
    expect(after.character.xp).toBe(0);
  });

  it('past the wall only against someone stronger, and each point needs a tougher tier', () => {
    expect(fightCeiling(25, 40)).toBe(25);
    expect(fightCeiling(25, 52)).toBe(26);
    expect(fightCeiling(25, 75)).toBe(28);
    expect(fightCeiling(25, 97)).toBe(29);
    expect(fightCeiling(25, 110)).toBe(30); // a 30 means you've traded blows with a legend
    expect(fightCeiling(28, 20)).toBe(28); // a race with a higher wall keeps it

    const atWall = life((d) => {
      for (const k of ['strength', 'agility', 'endurance', 'willpower'] as const) d.character.stats[k] = trainingWall(d.character, k);
    });
    const you = combatRating(atWall.character);
    const fights = (opponent: number) => {
      let s = atWall;
      for (let i = 0; i < 300; i++) s = produce(s, (d) => void growFromFight(d, opponent, 'battle'));
      return s;
    };
    const wall = trainingWall(atWall.character, 'strength');
    expect(fights(you - 3).character.stats.strength).toBe(wall); // weaker: never past the wall
    expect(fights(you + 10).character.stats.strength).toBe(wall); // stronger, but no body past 25 at that level
    const veteran = fights(60);
    expect(veteran.character.stats.strength).toBe(26);
    expect(veteran.log.some((l) => l.text.includes('past anything drills could do'))).toBe(true);
  });

  it("a lopsided build can't farm weak opponents past the wall", () => {
    // Strength at the wall, everything else weak: a low rating makes street fighters look strong.
    const s = life((d) => {
      d.character.age = 20;
      d.character.stats = { ...d.character.stats, strength: 25, agility: 8, endurance: 8, willpower: 8 };
    });
    const rng = new Rng(2);
    const after = produce(s, (d) => {
      for (let i = 0; i < 300; i++) {
        streetFight(d, rng);
        d.character.health = 100;
      }
    });
    expect(after.character.stats.strength).toBe(25);
  });

  it('street fights open at 12, against opponents no tougher than the region holds', () => {
    let s = setAction(life((d) => (d.character.age = 11)), 'live');
    expect(setAction(s, 'street_fights')).toBe(s);
    const r = advance(s, EMPTY_CONTENT, { kind: 'event' });
    expect(r.state.character.age).toBe(12);
    expect(r.stop).toBe('unlocked');
    s = life((d) => {
      d.character.age = 30;
      for (const k of ['strength', 'agility', 'endurance', 'willpower'] as const) d.character.stats[k] = 30;
    });
    const rng = new Rng(5);
    produce(s, (d) => {
      for (let i = 0; i < 20; i++) expect(streetFight(d, rng).opponent).toBeLessThanOrEqual(STREET_DANGER[d.character.region]);
    });
  });

  it('keep a record, show in summaries and stop autopilot on injury', () => {
    let s = life((d) => {
      d.character.age = 16;
      d.character.berries = 1e6;
      d.character.xp = 1e6; // max level: no ASI stops
      d.action = 'street_fights';
    });
    const r = advance(s, EMPTY_CONTENT, { kind: 'event' });
    expect(r.stop).toBe('injured');
    const { won, lost } = r.state.character.fights;
    expect(won + lost).toBeGreaterThan(0);
    s = advance(s, EMPTY_CONTENT, { kind: 'months', count: 1 }).state;
    expect(s.log.some((l) => /street fights, winning \d+ of \d+ fights?\./.test(l.text))).toBe(true);
  });
});

describe('combat rating', () => {
  it('sums the four combat modifiers and half the level', () => {
    const s = life((d) => {
      d.character.stats = { ...d.character.stats, strength: 20, agility: 16, endurance: 16, willpower: 14 };
      d.character.xp = 135; // level 4
    });
    expect(combatRating(s.character)).toBe(5 + 3 + 3 + 2 + 2);
    expect(powerTier(15).name).toBe('East Blue captain');
    expect(powerTier(4).name).toBe('Civilian');
    expect(powerTier(110).name).toBe('Peak');
  });
});

describe('the progress effect', () => {
  it('parses from Markdown and can go past the wall', () => {
    const md = parseEventMarkdown('---\nid: p\ntitle: P\n---\nA hard lesson.\n→ strength progress +40, xp +10\n');
    expect(md.events[0]!.raw.effects).toEqual({ progress: { strength: 40 }, xp: 10 });
    const s = life((d) => (d.character.stats.strength = trainingWall(d.character, 'strength')));
    const after = produce(s, (d) => applyEffects(d, { progress: { strength: 10_000 } }));
    expect(after.character.stats.strength).toBeGreaterThan(s.character.stats.strength);
  });
});

describe('save migration v11 → v12', () => {
  it('adds momentum, a teacher and a fight record', () => {
    const g = migrateGame(asV9(freshLife()))!;
    expect(g.character.momentum).toEqual(emptyStats());
    expect(g.character.teacher).toBe('self');
    expect(g.character.fights).toEqual({ won: 0, lost: 0 });
    expect(() => validateSave(g, INITIAL_META)).not.toThrow();
  });
});

describe('pace (docs/design/15-growth.md#the-resulting-pace)', () => {
  const COMBAT = ['strength', 'agility', 'endurance', 'willpower'] as const;
  /** Plays to `age` with plenty of money; `plan` gives the month's two actions and whether you're at a dojo. */
  function play(
    age: number,
    plan: (age: number, month: number) => { early: ActivityId; late: ActivityId; dojo: boolean },
    birthplace = 'loguetown',
  ): GameState {
    let s = freshLife({
      seed: 3,
      birthplace,
      allocation: birthplace === 'loguetown' ? alloc({ strength: 7, agility: 4, endurance: 4, willpower: 3 }) : alloc({ strength: 7 }),
    });
    for (let m = 0; s.character.age < age; m++) {
      s = produce(s, (d) => void (d.character.berries = Math.max(d.character.berries, 1e6)));
      const p = plan(s.character.age, m);
      s = playMonth(setTeacher(s, p.dojo ? 'dojo' : 'self'), EMPTY_CONTENT, p.early, p.late);
      if (!s.character.alive) throw new Error(`died at ${s.character.age}`);
    }
    return s;
  }
  /** A new regimen every three months, round the four combat scores. */
  const drills = (m: number): ActivityId => `train_${COMBAT[Math.floor(m / 3) % 4]!}`;
  /** At a dojo from the start: drills and sparring, then street fights from 15. */
  const fighter = (a: number, m: number) => ({ early: drills(m), late: a < 15 ? ('spar' as const) : ('street_fights' as const), dojo: true });

  it('training alone reaches the human peak and flattens out', () => {
    const s = play(20, (_a, m) => ({ early: drills(m), late: drills(m), dojo: false }));
    for (const k of COMBAT) {
      expect(s.character.stats[k], k).toBeGreaterThanOrEqual(16);
      expect(s.character.stats[k], k).toBeLessThanOrEqual(22);
    }
  });

  it('a fighter is far ahead by 20, and street fights alone never take anyone past the wall', () => {
    const trainer = play(20, (_a, m) => ({ early: drills(m), late: drills(m), dojo: false }));
    const at20 = play(20, fighter, 'wano');
    const avg = (s: GameState) => COMBAT.reduce((sum, k) => sum + s.character.stats[k], 0) / 4;
    expect(avg(at20)).toBeGreaterThanOrEqual(23);
    expect(combatRating(at20.character)).toBeGreaterThanOrEqual(combatRating(trainer.character) + 8);
    expect(levelForXp(at20.character.xp)).toBeGreaterThanOrEqual(12);
    // Past 25 takes opponents rated 52+ (New World veterans): with no Haki yet, no street fighter is.
    const at30 = play(30, fighter, 'wano');
    for (const k of COMBAT) expect(at30.character.stats[k], k).toBeLessThanOrEqual(trainingWall(at30.character, k));
  });

  it('nobody is a monster as a child, even sparring at a dojo from 6', () => {
    const s = play(12, fighter, 'wano');
    // About an East Blue captain's body: strong for a child, nowhere near the top.
    for (const k of COMBAT) expect(s.character.stats[k], k).toBeLessThanOrEqual(21);
    expect(combatRating(s.character)).toBeLessThanOrEqual(22);
    expect(levelForXp(s.character.xp)).toBeLessThanOrEqual(6);
  });
});

describe('regressions for actions and death causes', () => {
  it('collapsing from exhaustion at low health records exhaustion as the cause of death', () => {
    // Hard work at 98 fatigue with 10 health left (a street fight can leave you there).
    const s = produce(freshLife(), (d) => {
      d.character.age = 16;
      d.character.health = 10;
      d.character.fatigue = 98;
      doActivity(d, new Rng(1), 'work');
    });
    expect(s.character.alive).toBe(false);
    expect(s.character.causeOfDeath).toBe('Collapsed from exhaustion');
  });

  it('leaving a dojo swaps sparring for rest', () => {
    const s = setAction(setTeacher(freshLife(), 'dojo'), 'spar');
    expect(s.action).toBe('spar');
    const left = setTeacher(s, 'self');
    expect(left.action).toBe('rest');
  });

  it('advance to current or past date does not advance months', () => {
    const s = freshLife();
    const r = advance(s, EMPTY_CONTENT, { kind: 'date', date: s.date });
    expect(r.months).toBe(0);
    expect(r.state.date).toEqual(s.date);
  });
});
