import { produce } from 'immer';
import { getBirthplace } from '../content/birthplaces';
import { resolveRace } from '../content/compatibility';
import { getRace } from '../content/races';
import { emptyStats, newLife } from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import type { FlagValue, GameState, Gender, Race, Stats } from '../engine/types';

/** Everything the Workshop's test character form controls. Saved in localStorage. */
export interface TestSetup {
  birthplace: string;
  race: Race;
  raceVariant: string | null;
  gender: Gender;
  age: number;
  /** 1–12: the month of the test date (the character's birthday is in January). */
  month: number;
  willOfD: boolean;
  pastLife: string;
  devilFruit: string | null;
  stats: Stats;
  bounty: number;
  berries: number;
  /** One per line: `name` or `name = value`. */
  flags: string;
  worldFlags: string;
}

export const DEFAULT_SETUP: TestSetup = {
  birthplace: 'loguetown',
  race: 'human',
  raceVariant: null,
  gender: 'male',
  age: 6,
  month: 1,
  willOfD: false,
  pastLife: 'office_worker',
  devilFruit: null,
  stats: emptyStats(10),
  bounty: 0,
  berries: 0,
  flags: '',
  worldFlags: '',
};

/** "met_shanks\ndebt = 3\nrank = captain" → { met_shanks: true, debt: 3, rank: 'captain' } */
export function parseFlagText(text: string): Record<string, FlagValue> {
  const out: Record<string, FlagValue> = {};
  for (const raw of text.split(/[\n,]/)) {
    const line = raw.trim();
    if (!line) continue;
    const [name, ...rest] = line.split('=');
    const key = name!.trim();
    if (!key) continue;
    const value = rest.join('=').trim();
    if (!rest.length || value === 'true') out[key] = true;
    else if (value === 'false') out[key] = false;
    else if (/^-?\d+(\.\d+)?$/.test(value)) out[key] = Number(value);
    else out[key] = value.replace(/^["']|["']$/g, '');
  }
  return out;
}

const RICH = { ...INITIAL_META, totalPrestigeEarned: 10_000 };

/**
 * Builds a game state for testing events: a real new life for the birthplace
 * and race (so their flags and starting effects apply), then the form's age,
 * stats, money, fruit and flags laid on top. The birthday is in January, so
 * the date is (birth year + age, the form's month).
 */
export function buildTestState(setup: TestSetup): GameState {
  const race = resolveRace(setup.birthplace, setup.race);
  const variants = getRace(race).variants;
  const raceVariant = variants?.some((v) => v.id === setup.raceVariant) ? setup.raceVariant! : variants?.[0]?.id;
  const base = newLife(
    {
      name: 'Test Subject',
      gender: getBirthplace(setup.birthplace).forcedGender ?? setup.gender,
      birthplace: setup.birthplace,
      race,
      raceVariant,
      pastLife: setup.pastLife,
      allocation: emptyStats(),
      birthMonth: 1,
      birthDay: 1,
      seed: 1,
    },
    RICH,
  );
  return produce(base, (s) => {
    const ch = s.character;
    ch.age = setup.age;
    s.date = { year: ch.birthYear + setup.age, month: setup.month };
    ch.willOfD = setup.willOfD;
    ch.devilFruit = setup.devilFruit;
    ch.stats = { ...setup.stats };
    ch.bounty = setup.bounty;
    ch.berries = setup.berries;
    Object.assign(ch.flags, parseFlagText(setup.flags));
    Object.assign(s.worldFlags, parseFlagText(setup.worldFlags));
    s.log = [];
    s.pendingEvent = null;
    s.eventHistory = {};
    s.eventQueue = [];
    s.eventStreak = 0;
  });
}
