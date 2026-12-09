import { describe, expect, it } from 'vitest';
import {
  advanceMonth,
  advanceTurn,
  BASE_STAT,
  BIRTH_YEAR,
  creationPoints,
  DEFAULT_ACTION,
  emptyStats,
  newLife,
  resolveChoice,
  START_AGE,
  visibleChoices,
} from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { fullName } from '../engine/names';
import { EMPTY_CONTENT, fixtureContent, freshLife, lifeInput, passYear, playLife } from './fixtures';

const outcome = (text: string, effects?: object) => ({ text, effects });

describe('newLife', () => {
  it('starts on the sixth birthday, with base stats plus allocation', () => {
    // Loguetown gives no strength/agility bonus.
    const s = freshLife({ allocation: { ...emptyStats(), strength: 4 } });
    expect(s.character.age).toBe(START_AGE);
    expect(s.date).toEqual({ year: BIRTH_YEAR + START_AGE, month: s.character.birthMonth });
    expect(s.character.stats.strength).toBe(BASE_STAT + 4);
    expect(s.character.stats.agility).toBe(BASE_STAT);
    expect(s.action).toBe(DEFAULT_ACTION);
    expect(s.log).toHaveLength(2); // waking up, then your past life
  });

  it('enforces the creation point budget', () => {
    const over = { ...emptyStats(), strength: creationPoints(INITIAL_META) + 1 };
    expect(() => freshLife({ allocation: over })).toThrow();
  });

  it('grants more creation points with prestige', () => {
    expect(creationPoints({ ...INITIAL_META, totalPrestigeEarned: 50 })).toBeGreaterThan(
      creationPoints(INITIAL_META),
    );
  });

  it('requires a first and last name', () => {
    expect(() => newLife(lifeInput({ name: '   ' }), INITIAL_META)).toThrow(/first and last name/);
    expect(() => newLife(lifeInput({ name: 'Luffy' }), INITIAL_META)).toThrow(/first and last name/);
    expect(newLife(lifeInput({ name: ' Monkey   Luffy ' }), INITIAL_META).character.name).toBe('Monkey Luffy');
  });

  it('stores the family name first, as in One Piece', () => {
    expect(fullName('Luffy', 'Monkey')).toBe('Monkey Luffy');
    expect(fullName(' Nico ', ' Ro bin ')).toBe('Robin Nico');
    expect(fullName('Luffy', '')).toBe('Luffy');
  });
});

describe('advanceMonth', () => {
  it('a year of months brings the next birthday', () => {
    const start = freshLife();
    const s = passYear(start, EMPTY_CONTENT);
    expect(s.date).toEqual({ year: start.date.year + 1, month: start.date.month });
    expect(s.character.age).toBe(START_AGE + 1);
  });

  it('does not mutate the previous state', () => {
    const s = freshLife();
    const snapshot = structuredClone(s);
    advanceMonth(s, EMPTY_CONTENT);
    expect(s).toEqual(snapshot);
  });

  it('applies choiceless event effects immediately', () => {
    const content = fixtureContent([
      { id: 'gift', title: 'Gift', text: 'x', weight: 1, priority: true, effects: { berries: 100 } },
    ]);
    const start = freshLife();
    const s = advanceMonth(start, content);
    expect(s.character.berries - start.character.berries).toBe(100);
    expect(s.pendingEvent).toBeNull();
  });

  it('sets a pending event for events with choices and blocks time', () => {
    const content = fixtureContent([
      { id: 'pick', title: 'Pick', text: 'x', priority: true, choices: [{ text: 'ok', result: outcome('done') }] },
    ]);
    const s = advanceMonth(freshLife(), content);
    expect(s.pendingEvent).toEqual({ eventId: 'pick' });
    expect(advanceMonth(s, content)).toBe(s);
  });

  it('story events go ahead of random ones, one a turn', () => {
    const content = fixtureContent([
      { id: 'random', title: 'R', text: 'x', weight: 1000, effects: {} },
      { id: 'story', title: 'S', text: 'x', weight: 1, priority: true, effects: {} },
      { id: 'story2', title: 'S2', text: 'x', weight: 1, priority: true, effects: {} },
    ]);
    for (let seed = 1; seed <= 20; seed++) {
      const s = advanceTurn(advanceTurn(freshLife({ seed }), content), content);
      expect(s.eventHistory.story).toBeDefined();
      expect(s.eventHistory.story2).toBeDefined();
      expect(s.eventHistory.random).toBeUndefined();
    }
  });

  it('respects once and cooldown (in years)', () => {
    const content = fixtureContent([
      { id: 'once', title: 'O', text: 'x', priority: true, once: true, effects: {} },
      { id: 'cd', title: 'C', text: 'x', priority: true, cooldown: 3, effects: {} },
    ]);
    let s = freshLife();
    for (let i = 0; i < 144; i++) s = advanceMonth(s, content);
    const fired = (title: string) => s.log.filter((l) => l.text.startsWith(`${title}:`)).length;
    expect(fired('O')).toBe(1);
    // Every 36 months over 12 years: months 0, 36, 72 and 108.
    expect(fired('C')).toBe(4);
  });

  it('only fires events whose conditions pass', () => {
    const content = fixtureContent([
      { id: 'north', title: 'N', text: 'x', priority: true, conditions: { region: ['north_blue'] }, effects: {} },
    ]);
    let s = freshLife({ birthplace: 'loguetown' });
    for (let i = 0; i < 120; i++) s = advanceMonth(s, content);
    expect(s.eventHistory.north).toBeUndefined();
  });

  it('kills a character whose health hits zero', () => {
    const content = fixtureContent([
      { id: 'hurt', title: 'H', text: 'x', priority: true, effects: { health: -200 } },
    ]);
    const s = advanceMonth(freshLife(), content);
    expect(s.character.alive).toBe(false);
    expect(s.character.causeOfDeath).toBeTruthy();
    expect(advanceMonth(s, content)).toBe(s);
  });

  it('eventually kills everyone of old age', { timeout: 30_000 }, () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = playLife(EMPTY_CONTENT, seed);
      expect(s.character.alive, `seed ${seed}`).toBe(false);
      expect(s.character.causeOfDeath).toBe('Old age');
    }
  });
});

describe('resolveChoice', () => {
  const content = fixtureContent([
    {
      id: 'ev',
      title: 'Ev',
      text: 'x',
      priority: true,
      choices: [
        { text: 'plain', result: outcome('plain', { berries: 5 }) },
        { text: 'hidden', requires: { stats: { intellect: { min: 99 } } }, result: outcome('h') },
        {
          text: 'check',
          check: {
            stat: 'strength',
            dc: -100, // always 95%
            success: outcome('win', { flags: { won: true } }),
            failure: outcome('lose', { flags: { won: false } }),
          },
        },
      ],
    },
  ]);

  it('hides choices whose requirements fail', () => {
    const s = advanceMonth(freshLife(), content);
    expect(visibleChoices(s, content.eventsById.get('ev')!).map((c) => c.text)).toEqual([
      'plain',
      'check',
    ]);
  });

  it('applies a plain result and clears the pending event', () => {
    const start = freshLife();
    const s = resolveChoice(advanceMonth(start, content), content, 0);
    expect(s.character.berries - start.character.berries).toBe(5);
    expect(s.pendingEvent).toBeNull();
    expect(s.log.at(-1)!.text).toContain('plain');
  });

  it('resolves stat checks by visible index, mostly succeeding at 95%', () => {
    let wins = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const s = resolveChoice(advanceMonth(freshLife({ seed }), content), content, 1);
      expect(typeof s.character.flags.won).toBe('boolean');
      if (s.character.flags.won) wins++;
    }
    expect(wins).toBeGreaterThan(80);
  });

  it('ignores out-of-range choices and no-pending calls', () => {
    const s = advanceMonth(freshLife(), content);
    expect(resolveChoice(s, content, 9)).toBe(s);
    const idle = freshLife();
    expect(resolveChoice(idle, content, 0)).toBe(idle);
  });

  it('drops a pending event whose content was removed', () => {
    const s = advanceMonth(freshLife(), content);
    expect(resolveChoice(s, EMPTY_CONTENT, 0).pendingEvent).toBeNull();
  });
});

describe('determinism', () => {
  it('the same seed produces the same life', () => {
    const content = fixtureContent([
      {
        id: 'coin',
        title: 'Coin',
        text: 'x',
        choices: [
          {
            text: 'flip',
            check: { stat: 'agility', dc: 5, success: outcome('h', { berries: 1 }), failure: outcome('t', { health: -30 }) },
          },
        ],
      },
    ]);
    expect(playLife(content, 42)).toEqual(playLife(content, 42));
    expect(playLife(content, 42)).not.toEqual(playLife(content, 43));
  });
});
