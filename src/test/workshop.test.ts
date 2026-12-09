import { describe, expect, it } from 'vitest';
import { getContent } from '../content/loader';
import { forceEvent, resolveChoice } from '../engine/life';
import {
  blockers,
  explainConditions,
  findUnreachable,
  flagReport,
  summarizeConditions,
  timelineCoverage,
} from '../workshop/analysis';
import { buildTestState, DEFAULT_SETUP, parseFlagText } from '../workshop/testCharacter';
import { fixtureContent } from './fixtures';

const outcome = (text: string, effects?: object) => ({ text, effects });

describe('Event Workshop: test character', () => {
  it('builds a life with the chosen age, year, stats and flags', () => {
    const s = buildTestState({
      ...DEFAULT_SETUP,
      birthplace: 'flevance',
      age: 9,
      stats: { ...DEFAULT_SETUP.stats, intellect: 17 },
      flags: 'met_law\ndebt = 3',
      worldFlags: 'changed_x',
    });
    expect(s.character.age).toBe(9);
    expect(s.date).toEqual({ year: s.character.birthYear + 9, month: 1 });
    expect(s.character.stats.intellect).toBe(17);
    expect(s.character.flags).toMatchObject({ amber_lead_syndrome: true, met_law: true, debt: 3 });
    expect(s.worldFlags).toEqual({ changed_x: true });
    expect(s.log).toEqual([]);
  });

  it('forces a native race when the birthplace requires one', () => {
    expect(buildTestState({ ...DEFAULT_SETUP, birthplace: 'zou', race: 'human' }).character.race).toBe('mink');
  });

  it('reads flag text', () => {
    expect(parseFlagText('a\nb = false\nc = 2, d = captain\n\n')).toEqual({ a: true, b: false, c: 2, d: 'captain' });
  });
});

describe('Event Workshop: explaining conditions', () => {
  const s = buildTestState({ ...DEFAULT_SETUP, age: 10, flags: 'met_shanks' });
  it('checks each condition on its own', () => {
    expect(
      explainConditions(s, { age: { min: 8 }, year: { min: 1520 }, birthplace: ['loguetown'], flags: { met_shanks: true }, notFlags: ['met_shanks'] }),
    ).toEqual([
      { label: 'age 8+', ok: true },
      { label: 'year 1520+', ok: false },
      { label: 'born in loguetown', ok: true },
      { label: 'flag met_shanks', ok: true },
      { label: 'not flag met_shanks', ok: false },
    ]);
    expect(summarizeConditions(undefined)).toBe('any time');
    expect(summarizeConditions({ year: { min: 1518, max: 1522 }, bounty: { min: 1_000_000 } })).toBe('year 1518–1522 · bounty 1,000,000+');
  });

  it('notices once, cooldown and fully hidden choices', () => {
    const content = fixtureContent([
      { id: 'once', title: 't', text: 'x', once: true },
      { id: 'hidden', title: 't', text: 'x', choices: [{ text: 'c', requires: { bounty: { min: 1 } }, result: outcome('o') }] },
    ]);
    const fired = { ...s, eventHistory: { once: s.date } };
    expect(blockers(fired, content.eventsById.get('once')!)).toEqual(['already happened this life (once: true)']);
    expect(blockers(s, content.eventsById.get('hidden')!)).toEqual(['every choice is hidden by its "requires"']);
  });
});

describe('Event Workshop: playing events', () => {
  const content = fixtureContent([
    {
      id: 'duel',
      title: 'Duel',
      text: 'x',
      choices: [{ text: 'Fight', check: { stat: 'strength', dc: 30, success: outcome('won', { xp: 10 }), failure: outcome('lost', { health: -5 }) } }],
    },
    { id: 'gift', title: 'Gift', text: 'A gift.', effects: { berries: 100 } },
  ]);
  const s = buildTestState(DEFAULT_SETUP);

  it('fires any event, and can force either outcome of a check', () => {
    const pending = forceEvent(s, content.eventsById.get('duel')!);
    expect(pending.pendingEvent).toEqual({ eventId: 'duel' });
    expect(resolveChoice(pending, content, 0, 'success').log.at(-1)!.text).toMatch(/won/);
    expect(resolveChoice(pending, content, 0, 'failure').character.health).toBe(95);
  });

  it('applies a choiceless event right away', () => {
    expect(forceEvent(s, content.eventsById.get('gift')!).character.berries).toBe(s.character.berries + 100);
  });
});

describe('Event Workshop: coverage', () => {
  it('finds events nobody can reach', () => {
    const content = fixtureContent([
      { id: 'fine', title: 't', text: 'x', conditions: { year: { min: 1510 }, birthplace: ['loguetown'] } },
      { id: 'too_young', title: 't', text: 'x', conditions: { year: { max: 1505 } } }, // lives start in 1506 (Ohara: 1502)
      { id: 'never_young', title: 't', text: 'x', conditions: { year: { max: 1503 }, birthplace: ['loguetown'] } },
      { id: 'wrong_race', title: 't', text: 'x', conditions: { birthplace: ['zou'], race: ['human'] } },
    ]);
    expect(findUnreachable(content).map((e) => e.id)).toEqual(['never_young', 'wrong_race']);
  });

  it('reports flags that are needed but never set, and set but never checked', () => {
    const content = fixtureContent([
      { id: 'needs', title: 't', text: 'x', conditions: { flags: { met_buggy: true }, notFlags: ['scared'] } },
      { id: 'sets', title: 't', text: 'x', effects: { flags: { met_buggy: true, unused_thing: 1 }, worldFlags: { changed_y: true, rumor: true } } },
      { id: 'cure', title: 't', text: 'x', conditions: { flags: { amber_lead_syndrome: true, typo_flag: true } } },
    ]);
    const { flags, worldFlags } = flagReport(content);
    expect(flags.neverSet).toEqual([{ name: 'typo_flag', where: ['cure'] }]); // amber_lead comes from Flevance
    expect(flags.neverChecked).toEqual([{ name: 'unused_thing', where: ['sets'] }]);
    expect(worldFlags.neverChecked).toEqual([{ name: 'rumor', where: ['sets'] }]); // changed_* are canon changes
  });

  it('counts events per year', () => {
    const content = fixtureContent([
      { id: 'a', title: 't', text: 'x', conditions: { year: { min: 1510, max: 1511 } } },
      { id: 'b', title: 't', text: 'x' },
    ]);
    const { years, undated } = timelineCoverage(content, 1509, 1512);
    expect(years.map((y) => [y.year, y.dated.length])).toEqual([[1509, 0], [1510, 1], [1511, 1], [1512, 0]]);
    expect(undated.map((e) => e.id)).toEqual(['b']);
  });

  it('counts dated events (YYYY-MM windows) in every year they touch', () => {
    const content = fixtureContent([{ id: 'd', title: 't', text: 'x', conditions: { date: { min: '1510-11', max: '1511-02' } } }]);
    const { years, undated } = timelineCoverage(content, 1509, 1512);
    expect(years.map((y) => [y.year, y.dated.length])).toEqual([[1509, 0], [1510, 1], [1511, 1], [1512, 0]]);
    expect(undated).toEqual([]);
  });

  it('the real content has no unreachable events or missing flags', () => {
    const content = getContent();
    expect(findUnreachable(content).map((e) => e.id)).toEqual([]);
    expect(flagReport(content).flags.neverSet).toEqual([]);
  });
});
