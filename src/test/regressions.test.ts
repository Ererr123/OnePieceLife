/**
 * Regression tests for issues found in code review, plus timeline checks
 * for the dates quoted in birthplace text.
 */
import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { BIRTHPLACES, birthplaceLines } from '../content/birthplaces';
import { compatibleRaces } from '../content/compatibility';
import { getContent } from '../content/loader';
import { getRace } from '../content/races';
import { checkConditions } from '../engine/conditions';
import { advanceMonth, advanceTurn, newLife, pointsForStats, resolveChoice, SAVE_VERSION } from '../engine/life';
import { monthIndex } from '../engine/clock';
import { ACHIEVEMENTS, endLife, INITIAL_META, newAchievements } from '../engine/meta';
import { exportSave, importSave, migrateGame, migratePersisted } from '../engine/save';
import * as timeline from '../engine/timeline';
import { GENDERS, type GameState } from '../engine/types';
import { EMPTY_CONTENT, fixtureContent, asV9, freshLife, lifeInput, playLife } from './fixtures';

const outcome = (text: string, effects?: object) => ({ text, effects });

describe('soft-locks', () => {
  it('every real event is playable by every birthplace × race × gender', () => {
    const content = getContent();
    for (const b of BIRTHPLACES) {
      for (const race of compatibleRaces(b.id)) {
        if (pointsForStats(INITIAL_META, { birthplace: b.id, race }) < 0) continue; // unaffordable at base budget
        for (const gender of GENDERS) {
          for (const seed of [1, 2]) {
            // Forty years reaches well past canon (22–26); two-week turns make whole lives slow to run here.
            expect(() => playLife(content, seed, 40, { birthplace: b.id, race, gender }), `${b.id}/${race}/${gender}`).not.toThrow();
          }
        }
      }
    }
  }, 90_000);

  it('an event whose choices are all hidden never fires', () => {
    const content = fixtureContent([
      {
        id: 'locked',
        title: 'L',
        text: 'x',
        priority: true,
        choices: [{ text: 'genius only', requires: { stats: { intellect: { min: 99 } } }, result: outcome('o') }],
      },
    ]);
    let s = freshLife();
    for (let i = 0; i < 240; i++) s = advanceMonth(s, content);
    expect(s.eventHistory.locked).toBeUndefined();
    expect(s.pendingEvent).toBeNull();
  });

  it('a pending event removed from content can be dismissed', () => {
    const content = fixtureContent([
      { id: 'gone', title: 'G', text: 'x', priority: true, choices: [{ text: 'ok', result: outcome('o') }] },
    ]);
    const stuck = advanceMonth(freshLife(), content);
    expect(stuck.pendingEvent).toEqual({ eventId: 'gone' });
    const freed = resolveChoice(stuck, EMPTY_CONTENT, 0);
    expect(freed.pendingEvent).toBeNull();
    expect(advanceMonth(freed, EMPTY_CONTENT).date.month).toBe(freed.date.month + 1);
  });
});

describe('achievements and starting wealth', () => {
  it('Ohara does not unlock bounty achievements from its starting bounty', () => {
    const s = freshLife({ birthplace: 'ohara' });
    const got = newAchievements(s, INITIAL_META);
    expect(got).not.toContain('wanted');
    expect(got).not.toContain('wanted_10m');
  });

  it('bounty earned on top of the starting bounty does count', () => {
    const s = produce(freshLife({ birthplace: 'ohara' }), (d) => {
      d.character.bounty += 10_000_000;
    });
    expect(newAchievements(s, INITIAL_META)).toEqual(expect.arrayContaining(['wanted', 'wanted_10m']));
  });

  it('a World Noble does not unlock Treasure Hunter from inherited wealth', () => {
    expect(newAchievements(freshLife({ birthplace: 'mary_geoise' }), INITIAL_META)).not.toContain('rich');
  });

  it('a commoner who holds 1,000,000 ฿ does', () => {
    const rich = produce(freshLife(), (d) => {
      d.character.berries = 1_000_000;
    });
    expect(newAchievements(rich, INITIAL_META)).toContain('rich');
  });

  it('no birthplace × race unlocks any achievement at birth', () => {
    const rich = { ...INITIAL_META, totalPrestigeEarned: 1000 };
    for (const b of BIRTHPLACES) {
      for (const race of compatibleRaces(b.id)) {
        const s = newLife(lifeInput({ birthplace: b.id, race }), rich);
        expect(newAchievements(s, INITIAL_META), `${b.id}/${race}`).toEqual([]);
      }
    }
    expect(ACHIEVEMENTS.length).toBeGreaterThan(0);
  });
});

describe('flag semantics', () => {
  const s = produce(freshLife(), (d) => {
    d.character.flags = { yes: true, no: false, zero: 0, one: 1, empty: '', word: 'x' };
  });
  const check = (c: object) => checkConditions(s, c as never);

  it.each([
    [{ flags: { unset: false } }, true],
    [{ flags: { unset: true } }, false],
    [{ flags: { no: false } }, true],
    [{ flags: { zero: 0 } }, true],
    [{ flags: { one: 1 } }, true],
    [{ flags: { one: 2 } }, false],
    [{ flags: { word: 'x' } }, true],
    [{ notFlags: ['unset'] }, true],
    [{ notFlags: ['no'] }, true],
    [{ notFlags: ['zero'] }, true],
    [{ notFlags: ['empty'] }, true],
    [{ notFlags: ['yes'] }, false],
    [{ notFlags: ['one'] }, false],
    [{ notFlags: ['word'] }, false],
  ])('%j -> %s', (cond, expected) => {
    expect(check(cond)).toBe(expected);
  });

  it('world flags follow the same rules', () => {
    const w = produce(s, (d) => {
      d.worldFlags = { counter: 0 };
    });
    expect(checkConditions(w, { notWorldFlags: ['counter'] })).toBe(true);
    expect(checkConditions(w, { worldFlags: { never_set: false } })).toBe(true);
  });
});

describe('cooldown semantics', () => {
  const content = (cooldown: number) =>
    fixtureContent([{ id: 'tick', title: 'T', text: 'x', priority: true, cooldown, effects: {} }]);

  /** Months (counted from the start) in which the event fired, over 12 years of turns. */
  const firedMonths = (cooldown: number) => {
    let s = freshLife();
    const start = monthIndex(s.date);
    const months: number[] = [];
    for (let i = 0; i < 144 * 2; i++) {
      const before = s.eventHistory.tick;
      s = advanceTurn(s, content(cooldown));
      if (s.eventHistory.tick !== before) months.push(monthIndex(s.eventHistory.tick!) - start);
    }
    return months;
  };

  it('cooldown 0 lets an event fire once a year', () => {
    const months = firedMonths(0);
    expect(months).toHaveLength(12);
    expect(new Set(months.slice(1).map((m, i) => m - months[i]!))).toEqual(new Set([12]));
  });

  it('cooldown N spaces repeats exactly N years apart when nothing else competes', () => {
    const months = firedMonths(3);
    const gaps = months.slice(1).map((m, i) => m - months[i]!);
    expect(gaps.length).toBeGreaterThan(1);
    expect(new Set(gaps)).toEqual(new Set([36]));
  });
});

describe('saves', () => {
  const asV3 = (s: GameState) => {
    const v9 = asV9(s);
    const { raceVariant: _, ...character } = v9.character;
    return { ...v9, version: 3, character } as unknown as GameState;
  };

  it('v3 → v4 applies the default variant’s stats and flags', () => {
    const before = freshLife({ birthplace: 'zou', race: 'mink', raceVariant: 'dog' });
    // Strip the dog variant so this looks like a pre-variant save.
    const raw = produce(before, (d) => {
      d.character.stats.endurance -= 1;
      d.character.stats.willpower -= 1;
      delete d.character.flags.keen_nose;
    });
    const migrated = migrateGame(asV3(raw))!;
    const rabbit = getRace('mink').variants![0]!;
    expect(migrated.character.raceVariant).toBe(rabbit.id);
    expect(migrated.character.flags.mink_leap).toBe(true);
    // The rabbit's +1 agility lands on the old 0–100 scale, then v6 rescales it.
    expect(migrated.character.stats.agility).toBe(Math.round(8 + (raw.character.stats.agility + 1 - 5) / 5));
  });

  it('v3 → v4 doesn’t clamp old 0–100 stats to the new 30 cap before v6 rescales them', () => {
    const raw = produce(freshLife({ birthplace: 'zou', race: 'mink', raceVariant: 'rabbit' }), (d) => {
      d.character.stats.agility = 60; // old scale
      d.character.stats.endurance = 60;
      delete d.character.flags.mink_leap;
    });
    const migrated = migrateGame(asV3(raw))!;
    // Rabbit: +1 agility, -1 endurance on the old scale, then rescaled.
    expect(migrated.character.stats.agility).toBe(Math.min(20, Math.round(8 + (61 - 5) / 5)));
    expect(migrated.character.stats.endurance).toBe(Math.min(20, Math.round(8 + (59 - 5) / 5)));
    expect(migrated.character.stats.agility).toBeGreaterThan(13);
  });

  it('migratePersisted upgrades an old browser save, keeps meta and lastPrestige', () => {
    const old = { game: asV3(freshLife()), meta: { prestige: 4 }, lastPrestige: 7 };
    const result = migratePersisted(old);
    expect(result.game!.version).toBe(SAVE_VERSION);
    expect(result.meta).toEqual({ ...INITIAL_META, prestige: 4 });
    expect(result.lastPrestige).toBe(7);
  });

  it('migratePersisted handles an empty or missing state', () => {
    expect(migratePersisted(undefined)).toEqual({ game: null, meta: INITIAL_META, lastPrestige: null });
    expect(migratePersisted({ game: null })).toEqual({ game: null, meta: INITIAL_META, lastPrestige: null });
  });

  it('migratePersisted throws (instead of hanging) on a save from a newer version', () => {
    expect(() => migratePersisted({ game: { ...freshLife(), version: SAVE_VERSION + 1 } })).toThrow(/newer version/);
  });

  it('importSave accepts a null game with old partial meta', () => {
    const json = JSON.stringify({ format: 'one-piece-life-save', game: null, meta: { livesLived: 3 } });
    expect(importSave(json)).toEqual({ game: null, meta: { ...INITIAL_META, livesLived: 3 } });
  });

  it('importSave accepts a finished (dead) life', () => {
    const dead = playLife(EMPTY_CONTENT, 4);
    const meta = endLife(dead, INITIAL_META);
    expect(importSave(exportSave(dead, meta)).game).toEqual(dead);
  });

  it.each([
    ['missing version', (g: Record<string, unknown>) => ({ ...g, version: undefined })],
    ['missing character', (g: Record<string, unknown>) => ({ ...g, character: undefined })],
    ['non-numeric stat', (g: Record<string, unknown>) => ({ ...g, character: { ...(g.character as object), stats: { strength: 'lots' } } })],
    ['unknown race', (g: Record<string, unknown>) => ({ ...g, character: { ...(g.character as object), race: 'elf' } })],
    ['unknown birthplace', (g: Record<string, unknown>) => ({ ...g, character: { ...(g.character as object), birthplace: 'atlantis' } })],
    ['log not an array', (g: Record<string, unknown>) => ({ ...g, log: 'oops' })],
  ])('importSave rejects a damaged file: %s', (_, damage) => {
    const good = JSON.parse(exportSave(freshLife(), INITIAL_META));
    const bad = { ...good, game: damage(good.game) };
    expect(() => importSave(JSON.stringify(bad))).toThrow();
  });

  it('importSave rejects damaged meta', () => {
    const good = JSON.parse(exportSave(null, INITIAL_META));
    expect(() => importSave(JSON.stringify({ ...good, meta: { achievements: 'all of them' } }))).toThrow(/damaged/);
  });
});

describe('timeline in birthplace text', () => {
  // Canon anchors from timeline.ts, plus each route's own birth year (e.g. Ohara's 1496).
  const knownYears = new Set([
    ...Object.values(timeline).filter((v): v is number => typeof v === 'number' && v > 1400 && v < 1600),
    ...BIRTHPLACES.map((b) => b.birthYear ?? timeline.DEFAULT_BIRTH_YEAR),
  ]);

  it.each(BIRTHPLACES.map((b) => [b.id, b] as const))('%s only quotes canon years from timeline.ts', (_, b) => {
    const text = [b.blurb, ...birthplaceLines(b)].join(' ');
    for (const match of text.matchAll(/\b1[45]\d\d\b/g)) {
      expect(knownYears, `${b.id}: ${match[0]}`).toContain(Number(match[0]));
    }
  });

  it.each(BIRTHPLACES.map((b) => [b.id, b] as const))('%s states ages that match its birth year', (_, b) => {
    const birthYear = b.birthYear ?? timeline.DEFAULT_BIRTH_YEAR;
    const text = [b.blurb, ...birthplaceLines(b)].join(' ');
    for (const m of text.matchAll(/in (1[45]\d\d), when you are (\d+)/g)) {
      expect(Number(m[2]), `${b.id}: ${m[0]}`).toBe(Number(m[1]) - birthYear);
    }
  });

  it('canon anchors are consistent with each other', () => {
    expect(timeline.ROGER_EXECUTION_YEAR).toBe(timeline.DEFAULT_BIRTH_YEAR);
    expect(timeline.ACE_BIRTH_YEAR).toBeGreaterThan(timeline.ROGER_EXECUTION_YEAR);
    expect(timeline.CANON_START_YEAR - timeline.ACE_BIRTH_YEAR).toBe(20); // Ace is 20 at canon start
    expect(timeline.CANON_START_YEAR - timeline.SHANKS_ARM_YEAR).toBe(10); // Luffy 7 → 17
    expect(timeline.CANON_START_YEAR - timeline.ROBIN_BIRTH_YEAR).toBe(28);
    // "N years ago" as stated in the post-timeskip arcs.
    expect(timeline.POST_TIMESKIP_YEAR - timeline.ODEN_EXECUTION_YEAR).toBe(20); // Ch. 950
    expect(timeline.POST_TIMESKIP_YEAR - timeline.DRESSROSA_COUP_YEAR).toBe(10); // Ch. 745
    expect(timeline.POST_TIMESKIP_YEAR - timeline.FLEVANCE_FALL_YEAR).toBe(16); // Law, 10 then, is 26
    expect(timeline.POST_TIMESKIP_YEAR - timeline.FISHER_TIGER_RAID_YEAR).toBe(15);
    expect(timeline.CANON_START_YEAR - timeline.ENEL_SKYPIEA_YEAR).toBe(6); // Ch. 279
    expect(timeline.CANON_START_YEAR - timeline.OHARA_BUSTER_CALL_YEAR).toBe(20); // Robin, 8 then, is 28
  });

  it('Baterilla: Ace is born there after the MC, so the MC is older than Ace', () => {
    const ch = freshLife({ birthplace: 'baterilla' }).character;
    expect(ch.birthYear).toBeLessThan(timeline.ACE_BIRTH_YEAR);
  });

  it('no birthplace text still claims giants live for centuries', () => {
    for (const b of BIRTHPLACES) expect(b.blurb + birthplaceLines(b).join(' '), b.id).not.toMatch(/centur/i);
  });
});
