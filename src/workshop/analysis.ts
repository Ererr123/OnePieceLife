/**
 * Event Workshop analysis: pure functions, no React, so they're unit-tested.
 *
 *  - explainConditions: which conditions pass or fail for a test character
 *  - findUnreachable: events no character can ever trigger
 *  - flagReport: flags that are checked but never set, or set but never checked
 *  - timelineCoverage: how many events can fire in each year
 */
import { BIRTHPLACES } from '../content/birthplaces';
import { compatibleRaces } from '../content/compatibility';
import { DEVIL_FRUITS, FRUIT_CURSE } from '../content/devilFruits';
import type { Content } from '../content/loader';
import { PAST_LIVES } from '../content/pastLives';
import { RACES_DATA } from '../content/races';
import type { Conditions, Effects, GameEvent } from '../content/schema';
import { WILL_OF_D } from '../content/willOfD';
import { addMonths, formatDate, monthsBetween, MONTH_SHORT, parseDate } from '../engine/clock';
import { checkConditions } from '../engine/conditions';
import { cooldownMonths, newLife } from '../engine/life';
import { CANON_START_YEAR, DEFAULT_BIRTH_YEAR } from '../engine/timeline';
import { GENDERS, type GameState } from '../engine/types';

// ── Describing conditions ────────────────────────────────────────

type Range = { min?: number; max?: number };

function rangeText(r: Range): string {
  // Separators for money (1,000,000) but not years (1520).
  const f = (n: number) => (Math.abs(n) >= 10_000 ? n.toLocaleString('en-US') : String(n));
  if (r.min !== undefined && r.max !== undefined) return r.min === r.max ? f(r.min) : `${f(r.min)}–${f(r.max)}`;
  if (r.min !== undefined) return `${f(r.min)}+`;
  if (r.max !== undefined) return `up to ${f(r.max)}`;
  return 'any';
}

function dateRangeText(r: { min?: string; max?: string }): string {
  const f = (d: string) => formatDate(parseDate(d));
  if (r.min !== undefined && r.max !== undefined) return r.min === r.max ? f(r.min) : `${f(r.min)}–${f(r.max)}`;
  if (r.min !== undefined) return `${f(r.min)} on`;
  if (r.max !== undefined) return `up to ${f(r.max)}`;
  return 'any';
}

const flagText = (name: string, value: unknown) => (value === true ? name : `${name} = ${String(value)}`);

/** One readable line per condition, e.g. "year 1520+" or "flag amber_lead_syndrome". */
export interface ConditionLine {
  label: string;
  /** The condition on its own, so it can be checked separately. */
  part: Conditions;
}

export function conditionLines(c: Conditions | undefined): ConditionLine[] {
  if (!c) return [];
  const out: ConditionLine[] = [];
  const add = (label: string, part: Conditions) => out.push({ label, part });
  if (c.age) add(`age ${rangeText(c.age)}`, { age: c.age });
  if (c.year) add(`year ${rangeText(c.year)}`, { year: c.year });
  if (c.date) add(`date ${dateRangeText(c.date)}`, { date: c.date });
  if (c.month) add(`in ${c.month.map((m) => MONTH_SHORT[m - 1]).join(' or ')}`, { month: c.month });
  if (c.region) add(`region: ${c.region.join(' or ')}`, { region: c.region });
  if (c.birthplace) add(`born in ${c.birthplace.join(' or ')}`, { birthplace: c.birthplace });
  if (c.race) add(`race: ${c.race.join(' or ')}`, { race: c.race });
  if (c.gender) add(`gender: ${c.gender}`, { gender: c.gender });
  if (c.willOfD !== undefined) add(c.willOfD ? 'has the Will of D.' : 'no Will of D.', { willOfD: c.willOfD });
  if (c.pastLife) add(`past life: ${c.pastLife.join(' or ')}`, { pastLife: c.pastLife });
  for (const [k, r] of Object.entries(c.stats ?? {})) add(`${k} ${rangeText(r)}`, { stats: { [k]: r } });
  if (c.bounty) add(`bounty ${rangeText(c.bounty)}`, { bounty: c.bounty });
  if (c.berries) add(`berries ${rangeText(c.berries)}`, { berries: c.berries });
  if (c.hasDevilFruit !== undefined) add(c.hasDevilFruit ? 'has eaten a fruit' : 'no fruit eaten', { hasDevilFruit: c.hasDevilFruit });
  if (c.devilFruit) add(`fruit: ${c.devilFruit.join(' or ')}`, { devilFruit: c.devilFruit });
  if (c.fruitType) add(`fruit type: ${c.fruitType.join(' or ')}`, { fruitType: c.fruitType });
  if (c.holdsFruit !== undefined) add(c.holdsFruit ? 'carries a fruit' : 'carries no fruit', { holdsFruit: c.holdsFruit });
  for (const [k, v] of Object.entries(c.flags ?? {})) add(`flag ${flagText(k, v)}`, { flags: { [k]: v } });
  for (const k of c.notFlags ?? []) add(`not flag ${k}`, { notFlags: [k] });
  for (const [k, v] of Object.entries(c.worldFlags ?? {})) add(`world ${flagText(k, v)}`, { worldFlags: { [k]: v } });
  for (const k of c.notWorldFlags ?? []) add(`not world ${k}`, { notWorldFlags: [k] });
  return out;
}

/** Short one-line summary for the event list. */
export function summarizeConditions(c: Conditions | undefined): string {
  const lines = conditionLines(c).map((l) => l.label);
  return lines.length ? lines.join(' · ') : 'any time';
}

export interface ExplainedCondition {
  label: string;
  ok: boolean;
}

/** Each condition checked on its own against a character. */
export function explainConditions(state: GameState, c: Conditions | undefined): ExplainedCondition[] {
  return conditionLines(c).map(({ label, part }) => ({ label, ok: checkConditions(state, part) }));
}

/** Why an event wouldn't fire right now, beyond its conditions (once / cooldown / no visible choice). */
export function blockers(state: GameState, e: GameEvent): string[] {
  const out: string[] = [];
  const last = state.eventHistory[e.id];
  if (last !== undefined && e.once) out.push('already happened this life (once: true)');
  else if (last !== undefined && monthsBetween(last, state.date) < cooldownMonths(e)) {
    out.push(`on cooldown until ${formatDate(addMonths(last, cooldownMonths(e)))}`);
  }
  if (e.choices?.length && !e.choices.some((ch) => checkConditions(state, ch.requires))) {
    out.push('every choice is hidden by its "requires"');
  }
  return out;
}

// ── Reachability ─────────────────────────────────────────────────

/**
 * The parts of a condition that come from who you are and when (age, year,
 * place, race, gender). Everything else (flags, stats, money, fruit) can
 * change during a life, so reachability ignores it.
 */
function fixedPart(c: Conditions | undefined): Conditions {
  if (!c) return {};
  const { age, year, date, month, region, birthplace, race, gender } = c;
  return Object.fromEntries(
    Object.entries({ age, year, date, month, region, birthplace, race, gender }).filter(([, v]) => v !== undefined),
  ) as Conditions;
}

const MAX_AGE = 100;
const RICH = { prestige: 0, totalPrestigeEarned: 10_000, livesLived: 0, achievements: [], bestBounty: 0, oldestAge: 0 };

/** One starting character per birthplace × race × gender. */
function sampleCharacters(): GameState[] {
  const out: GameState[] = [];
  for (const b of BIRTHPLACES) {
    for (const race of compatibleRaces(b.id)) {
      for (const gender of GENDERS) {
        try {
          out.push(
            newLife(
              {
                name: 'Sample Person',
                gender,
                birthplace: b.id,
                race,
                pastLife: 'unemployed',
                allocation: { strength: 0, agility: 0, endurance: 0, intellect: 0, charisma: 0, willpower: 0 },
                seed: 1,
              },
              RICH,
            ),
          );
        } catch {
          // Unaffordable even with full prestige: nobody can play it, so skip.
        }
      }
    }
  }
  return out;
}

let samples: GameState[] | null = null;

/**
 * Events that no character can ever trigger: no birthplace/race/gender is
 * ever the right age in the right year and place. (Flags, stats, money and
 * fruits are ignored, since they change during play; see flagReport for
 * flags nothing sets.)
 */
export function findUnreachable(content: Content): GameEvent[] {
  samples ??= sampleCharacters();
  return content.events.filter((e) => {
    const c = fixedPart(e.conditions);
    if (!Object.keys(c).length) return false;
    return !samples!.some((base) => {
      // Try every age this character could live to, in every month: a
      // birthday can fall in any month, so an age spans two calendar years.
      const s: GameState = { ...base, character: { ...base.character } };
      const months = c.date || c.month ? 24 : 1;
      for (let age = base.character.age; age <= MAX_AGE; age++) {
        s.character.age = age;
        for (let i = 0; i < months; i++) {
          s.date = addMonths({ year: base.character.birthYear + age, month: 1 }, i);
          if (checkConditions(s, c)) return true;
        }
      }
      return false;
    });
  });
}

// ── Flags ────────────────────────────────────────────────────────

export interface FlagUse {
  name: string;
  /** Event ids (or "creation" for birthplaces, races, fruits…). */
  where: string[];
}

export interface FlagReport {
  /** Checked by a condition, but nothing ever sets them: those events can't fire. */
  neverSet: FlagUse[];
  /** Set by an event but never checked: fine if it's for later, but maybe a typo. */
  neverChecked: FlagUse[];
}

function allConditions(e: GameEvent): (Conditions | undefined)[] {
  return [e.conditions, ...(e.choices ?? []).flatMap((c) => [c.requires, c.check?.advantage, c.check?.disadvantage])];
}

function allEffects(e: GameEvent): (Effects | undefined)[] {
  return [
    e.effects,
    ...(e.choices ?? []).flatMap((c) => [c.result?.effects, c.check?.success.effects, c.check?.failure.effects]),
  ];
}

/** Flags set when a life is created (birthplaces, races, fruits, Will of D., past lives, engine). */
function creationFlags(): Set<string> {
  const effects: (Effects | undefined)[] = [
    ...BIRTHPLACES.map((b) => b.effects),
    ...RACES_DATA.flatMap((r) => [r.effects, ...(r.variants ?? []).map((v) => v.effects)]),
    ...DEVIL_FRUITS.map((f) => f.effects),
    FRUIT_CURSE,
    WILL_OF_D.effects,
    ...PAST_LIVES.map((p) => p.effects),
  ];
  const names = new Set(effects.flatMap((e) => Object.keys(e?.flags ?? {})));
  names.add('fruit_from_creation'); // set by newLife
  return names;
}

function addUse(map: Map<string, string[]>, name: string, where: string) {
  const list = map.get(name) ?? [];
  if (!list.includes(where)) list.push(where);
  map.set(name, list);
}

/**
 * Character flags and world flags, separately. World flags starting with
 * `changed_` record canon changes (they award prestige), so they don't need
 * to be checked anywhere.
 */
export function flagReport(content: Content): { flags: FlagReport; worldFlags: FlagReport } {
  const read = { flags: new Map<string, string[]>(), worldFlags: new Map<string, string[]>() };
  const set = { flags: new Map<string, string[]>(), worldFlags: new Map<string, string[]>() };
  for (const name of creationFlags()) addUse(set.flags, name, 'creation');

  // Scene beats set and check flags too (the openings set most of the early ones).
  const everything = [...content.events, ...content.beats.values()];
  for (const e of everything) {
    for (const c of allConditions(e)) {
      for (const k of [...Object.keys(c?.flags ?? {}), ...(c?.notFlags ?? [])]) addUse(read.flags, k, e.id);
      for (const k of [...Object.keys(c?.worldFlags ?? {}), ...(c?.notWorldFlags ?? [])]) addUse(read.worldFlags, k, e.id);
    }
    for (const fx of allEffects(e)) {
      for (const k of Object.keys(fx?.flags ?? {})) addUse(set.flags, k, e.id);
      for (const k of Object.keys(fx?.worldFlags ?? {})) addUse(set.worldFlags, k, e.id);
    }
  }

  // A condition that only asks for a flag to be unset/false is satisfiable without anything setting it.
  const needsSetting = (kind: 'flags' | 'worldFlags', name: string) =>
    everything.some((e) =>
      allConditions(e).some((c) => {
        const v = c?.[kind]?.[name];
        return v !== undefined && v !== false;
      }),
    );

  const report = (kind: 'flags' | 'worldFlags'): FlagReport => ({
    neverSet: [...read[kind]]
      .filter(([name]) => !set[kind].has(name) && needsSetting(kind, name))
      .map(([name, where]) => ({ name, where })),
    neverChecked: [...set[kind]]
      .filter(([name, where]) => !read[kind].has(name) && !(kind === 'worldFlags' && name.startsWith('changed_')) && !where.every((w) => w === 'creation'))
      .map(([name, where]) => ({ name, where: where.filter((w) => w !== 'creation') })),
  });
  return { flags: report('flags'), worldFlags: report('worldFlags') };
}

// ── Timeline ─────────────────────────────────────────────────────

export interface YearCoverage {
  year: number;
  /** Events limited to a year or date range that includes (part of) this year. */
  dated: GameEvent[];
}

/** Events that can fire in each year from the default birth year to a few years past canon. */
export function timelineCoverage(content: Content, from = DEFAULT_BIRTH_YEAR, to = CANON_START_YEAR + 8): {
  years: YearCoverage[];
  /** Events with no year (or age) limit: they can fire in any year. */
  undated: GameEvent[];
} {
  const events = content.events;
  const undated = events.filter((e) => !e.conditions?.year && !e.conditions?.date);
  const years: YearCoverage[] = [];
  for (let year = from; year <= to; year++) {
    years.push({
      year,
      dated: events.filter((e) => {
        const y = e.conditions?.year;
        const d = e.conditions?.date;
        if (!y && !d) return false;
        const inYear = !y || ((y.min === undefined || year >= y.min) && (y.max === undefined || year <= y.max));
        const inDate =
          !d ||
          ((d.min === undefined || year >= parseDate(d.min).year) && (d.max === undefined || year <= parseDate(d.max).year));
        return inYear && inDate;
      }),
    });
  }
  return { years, undated };
}
