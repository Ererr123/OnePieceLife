import { produce } from 'immer';
import type { Content } from '../content/loader';
import { getBirthplace } from '../content/birthplaces';
import { getRace, getVariant } from '../content/races';
import { raceConflict, resolveRace } from '../content/compatibility';
import type { Choice, GameEvent, Outcome } from '../content/schema';
import { WILL_OF_D, willOfDConflict } from '../content/willOfD';
import { checkConditions } from './conditions';
import { applyEffects, describeEffects, kill, STAT_MAX } from './effects';
import { displayName } from './names';
import { Rng } from './rng';
import { DEFAULT_BIRTH_YEAR, DEFAULT_START_AGE } from './timeline';
import {
  STAT_KEYS,
  type GameState,
  type LogEntry,
  type MetaState,
  type NewLifeInput,
  type Race,
  type StatKey,
  type Stats,
} from './types';

export const SAVE_VERSION = 5;
export const ACTIONS_PER_YEAR = 3;
/** Every route starts at START_AGE; a birthplace may override the birth year (see Ohara). */
export const BIRTH_YEAR = DEFAULT_BIRTH_YEAR;
export const START_AGE = DEFAULT_START_AGE;
export const BASE_STAT = 5;
/** Shared pool for birthplace cost + stat allocation. */
export const BASE_CREATION_POINTS = 15;
const MAX_LOG = 400;
/** Chance a non-story year has a random event at all. */
const RANDOM_EVENT_CHANCE = 0.75;

export function creationPoints(meta: MetaState): number {
  return BASE_CREATION_POINTS + Math.min(30, Math.floor(meta.totalPrestigeEarned / 5));
}

export function emptyStats(value = 0): Stats {
  return Object.fromEntries(STAT_KEYS.map((k) => [k, value])) as Stats;
}

export { resolveRace };

/**
 * Race cost after birthplace. Native races are priced into the birthplace,
 * and homeland-only races have no cost of their own.
 */
export function raceCost(birthplaceId: string, chosen: Race): number {
  return getBirthplace(birthplaceId).nativeRaces ? 0 : (getRace(chosen).cost ?? 0);
}

/**
 * Points left for stats after birthplace, race and the Will of D.
 * (A negative birthplace cost grants points.)
 */
export function pointsForStats(
  meta: MetaState,
  birthplaceId: string,
  race: Race = 'human',
  willOfD = false,
): number {
  return (
    creationPoints(meta) -
    getBirthplace(birthplaceId).cost -
    raceCost(birthplaceId, race) -
    (willOfD ? WILL_OF_D.cost : 0)
  );
}

export function newLife(input: NewLifeInput, meta: MetaState): GameState {
  const birthplace = getBirthplace(input.birthplace);
  const raceId = resolveRace(birthplace.id, input.race);
  const race = getRace(raceId);
  const conflict = raceConflict(birthplace.id, raceId);
  if (conflict) throw new Error(conflict);
  // A variant picked for another race (e.g. "shark" after switching to Merfolk) is ignored.
  const variant = getVariant(raceId, race.variants?.some((v) => v.id === input.raceVariant) ? input.raceVariant : null);
  const willOfD = input.willOfD ?? false;
  const dConflict = willOfD ? willOfDConflict(raceId) : null;
  if (dConflict) throw new Error(dConflict);
  if (STAT_KEYS.some((k) => input.allocation[k] < 0)) throw new Error('Negative allocation');
  const spent = STAT_KEYS.reduce((s, k) => s + input.allocation[k], 0);
  const budget = pointsForStats(meta, birthplace.id, input.race, willOfD);
  if (budget < 0) {
    throw new Error(`Not enough points for ${birthplace.name} + ${race.name}${willOfD ? ' + Will of D.' : ''}`);
  }
  if (spent > budget) throw new Error('Too many creation points spent');

  const rng = new Rng(input.seed >>> 0);
  const stats = emptyStats(BASE_STAT);
  for (const k of STAT_KEYS) stats[k] += input.allocation[k];

  const birthYear = birthplace.birthYear ?? BIRTH_YEAR;
  const startAge = START_AGE;
  const year = birthYear + startAge;
  const state: GameState = {
    version: SAVE_VERSION,
    rngState: 0,
    year,
    character: {
      name: input.name.trim() || 'Nameless',
      age: startAge,
      birthYear,
      gender: birthplace.forcedGender ?? input.gender,
      race: raceId,
      raceVariant: variant?.id ?? null,
      birthplace: birthplace.id,
      region: birthplace.region,
      willOfD,
      stats,
      health: 100,
      berries: 0,
      bounty: 0,
      startingBounty: 0,
      reputation: { marines: 0, pirates: 0, revolutionaries: 0 },
      devilFruit: null,
      flags: {},
      alive: true,
      causeOfDeath: null,
      lifespan: 0,
    },
    worldFlags: {},
    log: [],
    pendingEvent: null,
    actionsLeft: ACTIONS_PER_YEAR,
    eventHistory: {},
  };
  applyEffects(state, race.effects);
  applyEffects(state, variant?.effects);
  applyEffects(state, birthplace.effects);
  if (willOfD) applyEffects(state, WILL_OF_D.effects);
  const ch = state.character;
  ch.startingBounty = ch.bounty;
  ch.lifespan = rng.int(65, 85) + Math.floor(ch.stats.endurance / 5);
  state.rngState = rng.state;
  const shownName = displayName(ch.name, ch.willOfD);
  pushLog(state, {
    text:
      birthplace.intro?.(shownName) ??
      `Year ${year}, ${birthplace.name}. At ${startAge} years old, ${shownName} wakes from a fever with memories of another life, and of a story about a boy in a straw hat. The Great Pirate Era has begun. You know how it unfolds... for now.`,
    tone: 'story',
  });
  return state;
}

function pushLog(state: GameState, entry: Omit<LogEntry, 'year' | 'age'>): void {
  state.log.push({ year: state.year, age: state.character.age, ...entry });
  if (state.log.length > MAX_LOG) state.log.splice(0, state.log.length - MAX_LOG);
}

function isEligible(state: GameState, e: GameEvent): boolean {
  const last = state.eventHistory[e.id];
  if (last !== undefined) {
    if (e.once) return false;
    if (state.year - last < Math.max(1, e.cooldown)) return false;
  }
  if (!checkConditions(state, e.conditions)) return false;
  // An event whose choices are all hidden would leave the player stuck.
  if (e.choices && e.choices.length > 0 && visibleChoices(state, e).length === 0) return false;
  return true;
}

export function eligibleEvents(state: GameState, content: Content): GameEvent[] {
  return content.events.filter((e) => isEligible(state, e));
}

function finalizeDeath(state: GameState): void {
  const ch = state.character;
  if (ch.alive && ch.health <= 0) kill(ch, 'Succumbed to your wounds');
  if (!ch.alive) {
    state.pendingEvent = null;
    pushLog(state, { text: `${ch.name} has died. Cause: ${ch.causeOfDeath}.`, tone: 'bad' });
  }
}

function fireEvent(state: GameState, event: GameEvent): void {
  state.eventHistory[event.id] = state.year;
  if (event.choices && event.choices.length > 0) {
    state.pendingEvent = { eventId: event.id };
    return;
  }
  applyEffects(state, event.effects);
  const fx = describeEffects(event.effects);
  pushLog(state, {
    text: `${event.title}: ${event.text}${fx ? ` (${fx})` : ''}`,
    tone: event.tone ?? 'normal',
  });
}

export function ageUp(prev: GameState, content: Content): GameState {
  if (!prev.character.alive || prev.pendingEvent) return prev;
  return produce(prev, (state) => {
    const rng = new Rng(state.rngState);
    const ch = state.character;
    state.year += 1;
    ch.age += 1;
    state.actionsLeft = ACTIONS_PER_YEAR;
    ch.health = Math.min(100, ch.health + 5);

    if (ch.age > ch.lifespan && rng.chance((ch.age - ch.lifespan) * 0.12)) {
      kill(ch, 'Old age');
    } else {
      const eligible = eligibleEvents(state, content);
      const story = eligible.filter((e) => e.priority);
      const pool = story.length > 0 ? story : eligible;
      const roll = story.length > 0 || rng.chance(RANDOM_EVENT_CHANCE);
      const event = roll ? rng.weighted(pool, (e) => e.weight) : undefined;
      if (event) fireEvent(state, event);
      else pushLog(state, { text: 'A quiet year passes.' });
    }

    state.rngState = rng.state;
    finalizeDeath(state);
  });
}

export function visibleChoices(state: GameState, event: GameEvent): Choice[] {
  return (event.choices ?? []).filter((c) => checkConditions(state, c.requires));
}

export function checkChance(state: GameState, stat: StatKey, difficulty: number): number {
  const p = 0.5 + (state.character.stats[stat] - difficulty) / 40;
  return Math.min(0.95, Math.max(0.05, p));
}

export function resolveChoice(prev: GameState, content: Content, choiceIndex: number): GameState {
  const pending = prev.pendingEvent;
  if (!pending) return prev;
  const event = content.eventsById.get(pending.eventId);
  if (!event) {
    // Content removed since save; drop the event rather than soft-locking.
    return produce(prev, (s) => {
      s.pendingEvent = null;
    });
  }
  const choice = visibleChoices(prev, event)[choiceIndex];
  if (!choice) return prev;

  return produce(prev, (state) => {
    const rng = new Rng(state.rngState);
    let outcome: Outcome;
    let tag = '';
    if (choice.check) {
      const ok = rng.chance(checkChance(state, choice.check.stat, choice.check.difficulty));
      outcome = ok ? choice.check.success : choice.check.failure;
      tag = ok ? ' [success]' : ' [failure]';
    } else {
      outcome = choice.result!;
    }
    applyEffects(state, outcome.effects);
    const fx = describeEffects(outcome.effects);
    pushLog(state, {
      text: `${event.title}: "${choice.text}"${tag}. ${outcome.text}${fx ? ` (${fx})` : ''}`,
      tone: tag === ' [failure]' ? 'bad' : (event.tone ?? 'normal'),
    });
    state.pendingEvent = null;
    state.rngState = rng.state;
    finalizeDeath(state);
  });
}

export type ActionId = `train_${StatKey}` | 'rest' | 'work';

export interface ActionDef {
  id: ActionId;
  label: string;
  minAge: number;
}

const TRAIN_LABELS: Record<StatKey, string> = {
  strength: 'Lift & spar',
  agility: 'Run the docks',
  endurance: 'Swim drills',
  intellect: 'Study charts',
  charisma: 'Talk to sailors',
  willpower: 'Meditate',
};

export const ACTIONS: ActionDef[] = [
  ...STAT_KEYS.map((k) => ({ id: `train_${k}` as const, label: TRAIN_LABELS[k], minAge: 0 })),
  { id: 'rest', label: 'Rest', minAge: 0 },
  { id: 'work', label: 'Odd jobs', minAge: 8 },
];

export function doAction(prev: GameState, id: ActionId): GameState {
  const ch0 = prev.character;
  const def = ACTIONS.find((a) => a.id === id);
  if (!def || !ch0.alive || prev.pendingEvent || prev.actionsLeft <= 0 || ch0.age < def.minAge) {
    return prev;
  }
  return produce(prev, (state) => {
    const rng = new Rng(state.rngState);
    const ch = state.character;
    state.actionsLeft -= 1;

    if (id === 'rest') {
      ch.health = Math.min(100, ch.health + 15);
      pushLog(state, { text: 'You rest and recover. (+15 health)' });
    } else if (id === 'work') {
      const pay = rng.int(50, 150) * (1 + Math.floor(ch.age / 6));
      ch.berries += pay;
      pushLog(state, { text: `You haul crates at the harbor. (+${pay} ฿)` });
    } else {
      const stat = id.slice('train_'.length) as StatKey;
      // Diminishing returns as the stat climbs.
      const current = ch.stats[stat];
      const base = ch.age < 12 ? rng.int(1, 2) : rng.int(1, 3);
      const gain = current > 60 ? (rng.chance(0.5) ? 1 : 0) : base;
      ch.stats[stat] = Math.min(STAT_MAX, current + gain);
      pushLog(state, { text: `${TRAIN_LABELS[stat]}. (+${gain} ${stat})` });
    }
    state.rngState = rng.state;
  });
}
