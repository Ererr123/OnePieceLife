import { produce } from 'immer';
import type { Content } from '../content/loader';
import { getBirthplace } from '../content/birthplaces';
import { getRace, getVariant } from '../content/races';
import { raceConflict, resolveRace } from '../content/compatibility';
import type { Choice, GameEvent, Outcome } from '../content/schema';
import { fruitName, fruitValue, getDevilFruit } from '../content/devilFruits';
import { DEFAULT_PAST_LIFE, getPastLife } from '../content/pastLives';
import { WILL_OF_D, willOfDConflict } from '../content/willOfD';
import { checkConditions } from './conditions';
import { applyEffects, describeEffects, eatFruit, kill } from './effects';
import { pushLog } from './log';
import { displayName, hasFirstAndLastName } from './names';
import { isValidPortrait } from './portrait';
import { Rng } from './rng';
import {
  addTraining,
  allocationCost,
  BASE_STAT,
  CREATION_MAX,
  gainXp,
  modifier,
  rollChance,
  STARTING_MAX,
  traitRoll,
  ADULT_PROGRESS,
  CHILD_PROGRESS,
  naturalLimit,
  nextThreshold,
  STAT_MAX,
  XP_PER_ACTION,
  XP_PER_TRAINING,
  XP_PER_YEAR,
  type Roll,
} from './stats';
import { AMBER_LEAD_DEATH_AGE, DEFAULT_BIRTH_YEAR, DEFAULT_START_AGE } from './timeline';
import {
  STAT_KEYS,
  type GameState,
  type MetaState,
  type NewLifeInput,
  type Race,
  type StatKey,
  type Stats,
} from './types';

export const SAVE_VERSION = 9;
export const ACTIONS_PER_YEAR = 3;
/** Every route starts at START_AGE; a birthplace may override the birth year (see Ohara). */
export const BIRTH_YEAR = DEFAULT_BIRTH_YEAR;
export const START_AGE = DEFAULT_START_AGE;
export { BASE_STAT };
/** Shared pool for birthplace cost + stat allocation. */
export const BASE_CREATION_POINTS = 20;
/** Most extra creation points prestige can add (1 per 5 prestige earned). */
export const MAX_PRESTIGE_POINTS = 15;
/** Chance a non-story year has a random event at all. */
const RANDOM_EVENT_CHANCE = 0.75;

export function creationPoints(meta: MetaState): number {
  return BASE_CREATION_POINTS + Math.min(MAX_PRESTIGE_POINTS, Math.floor(meta.totalPrestigeEarned / 5));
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

/** The character-creation choices that cost points. */
export type CreationPicks = Pick<NewLifeInput, 'birthplace'> &
  Partial<Pick<NewLifeInput, 'race' | 'willOfD' | 'devilFruit' | 'pastLife'>>;

/**
 * Points left for stats after birthplace, race, the Will of D. and a devil
 * fruit, plus any past-life bonus. (Negative costs grant points.)
 */
export function pointsForStats(meta: MetaState, picks: CreationPicks): number {
  const { birthplace, race = 'human', willOfD = false, devilFruit = null } = picks;
  return (
    creationPoints(meta) -
    getBirthplace(birthplace).cost -
    raceCost(birthplace, race) -
    (willOfD ? WILL_OF_D.cost : 0) -
    (devilFruit ? getDevilFruit(devilFruit).cost : 0) +
    (getPastLife(picks.pastLife ?? DEFAULT_PAST_LIFE).bonusPoints ?? 0)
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
  if (STAT_KEYS.some((k) => !Number.isInteger(input.allocation[k]) || input.allocation[k] < 0)) {
    throw new Error('Negative allocation');
  }
  if (STAT_KEYS.some((k) => BASE_STAT + input.allocation[k] > CREATION_MAX)) {
    throw new Error(`Scores can only be bought up to ${CREATION_MAX}`);
  }
  if (!hasFirstAndLastName(input.name)) throw new Error('Enter a first and last name');
  if (input.portrait != null && !isValidPortrait(input.portrait)) throw new Error('That picture is too large or not an image');
  const pastLife = getPastLife(input.pastLife ?? DEFAULT_PAST_LIFE);
  const spent = allocationCost(input.allocation);
  const fruit = input.devilFruit ? getDevilFruit(input.devilFruit) : null;
  const budget = pointsForStats(meta, {
    birthplace: birthplace.id,
    race: input.race,
    willOfD,
    devilFruit: fruit?.id ?? null,
    pastLife: pastLife.id,
  });
  if (budget < 0) {
    const extras = [willOfD && 'Will of D.', fruit?.name].filter(Boolean).join(' + ');
    throw new Error(`Not enough points for ${birthplace.name} + ${race.name}${extras ? ` + ${extras}` : ''}`);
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
      name: input.name.trim().replace(/\s+/g, ' '),
      age: startAge,
      birthYear,
      gender: birthplace.forcedGender ?? input.gender,
      race: raceId,
      raceVariant: variant?.id ?? null,
      birthplace: birthplace.id,
      region: birthplace.region,
      willOfD,
      pastLife: pastLife.id,
      stats,
      training: emptyStats(),
      xp: 0,
      asiPoints: 0,
      health: 100,
      berries: 0,
      bounty: 0,
      startingBounty: 0,
      reputation: { marines: 0, pirates: 0, revolutionaries: 0 },
      devilFruit: null,
      heldFruits: [],
      flags: {},
      alive: true,
      causeOfDeath: null,
      lifespan: 0,
      portrait: input.portrait ?? null,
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
  applyEffects(state, pastLife.effects);
  if (willOfD) applyEffects(state, WILL_OF_D.effects);
  // Marked so the "eat a Devil Fruit" achievement still has to be earned in play.
  if (fruit) applyEffects(state, { devilFruit: fruit.id, flags: { fruit_from_creation: true } });
  const ch = state.character;
  // Bonuses stack, but no score starts above STARTING_MAX (training and events go further).
  for (const k of STAT_KEYS) ch.stats[k] = Math.min(ch.stats[k], STARTING_MAX);
  ch.startingBounty = ch.bounty;
  ch.lifespan = rng.int(65, 85) + Math.max(0, modifier(ch.stats.endurance)) * 2;
  state.rngState = rng.state;
  const shownName = displayName(ch.name, ch.willOfD);
  pushLog(state, {
    text:
      birthplace.intro?.(shownName) ??
      `Year ${year}, ${birthplace.name}. At ${startAge} years old, ${shownName} wakes from a fever with memories of another life, and of a story about a boy in a straw hat. The Great Pirate Era has begun. You know how it unfolds... for now.`,
    tone: 'story',
  });
  pushLog(state, {
    text: `In your last life you were ${pastLife.roleByGender?.[ch.gender] ?? pastLife.role}. ${pastLife.recollection} You remember the whole story, right up to the last chapter you read before you died. You have no family in this world. Whoever you become, you choose it yourself.`,
    tone: 'story',
  });
  if (fruit) {
    pushLog(state, {
      text: `Not long after, you find a strange swirled fruit you recognize at once: the ${fruit.name}. It tastes horrible. You eat every bite.${
        fruit.canonUser ? ` In the story you remember, ${fruit.canonUser} ate this fruit. Not anymore.` : ''
      }`,
      tone: 'story',
    });
  }
  return state;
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
    pushLog(state, { text: `${displayName(ch.name, ch.willOfD)} has died. Cause: ${ch.causeOfDeath}.`, tone: 'bad' });
  }
}

/** Fire a specific event right now, ignoring its conditions (Event Workshop). */
export function forceEvent(prev: GameState, event: GameEvent): GameState {
  return produce(prev, (state) => {
    state.pendingEvent = null;
    fireEvent(state, event);
    finalizeDeath(state);
  });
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
    gainXp(state, XP_PER_YEAR);

    // Amber Lead Syndrome is fatal unless an event cures it (clears the flag).
    const amberLead = !!ch.flags.amber_lead_syndrome;
    if (amberLead && ch.age >= AMBER_LEAD_DEATH_AGE) {
      kill(ch, 'Amber Lead Syndrome');
    } else if (ch.age > ch.lifespan && rng.chance((ch.age - ch.lifespan) * 0.12)) {
      kill(ch, 'Old age');
    } else {
      if (amberLead) {
        const left = AMBER_LEAD_DEATH_AGE - ch.age;
        pushLog(state, {
          text: `The white patches of Amber Lead Syndrome spread. Without a cure, you have ${left} year${left === 1 ? '' : 's'} left.`,
          tone: 'bad',
        });
      }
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

/** The roll for a check: trait flags plus the check's own advantage/disadvantage conditions. */
export function checkRoll(state: GameState, check: NonNullable<Choice['check']>): Roll {
  const traits = traitRoll(state.character, check.stat);
  return {
    advantage: traits.advantage || (!!check.advantage && checkConditions(state, check.advantage)),
    disadvantage: traits.disadvantage || (!!check.disadvantage && checkConditions(state, check.disadvantage)),
  };
}

/** Chance to pass a check: d20 + modifier vs DC, with advantage/disadvantage. */
export function checkChance(state: GameState, check: NonNullable<Choice['check']>): number {
  return rollChance(state.character.stats[check.stat], check.dc, checkRoll(state, check));
}

/**
 * Pick a choice of the pending event. `force` decides a check's outcome
 * instead of rolling (the Event Workshop uses it to test both branches).
 */
export function resolveChoice(
  prev: GameState,
  content: Content,
  choiceIndex: number,
  force?: 'success' | 'failure',
): GameState {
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
      const ok = force ? force === 'success' : rng.chance(checkChance(state, choice.check));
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

const STAT_NAMES: Record<StatKey, string> = {
  strength: 'Strength',
  agility: 'Agility',
  endurance: 'Endurance',
  intellect: 'Intellect',
  charisma: 'Charisma',
  willpower: 'Willpower',
};

/** Sell a carried fruit on the black market. */
export function sellFruit(prev: GameState, index: number): GameState {
  const id = prev.character.heldFruits[index];
  if (id === undefined || !prev.character.alive || prev.pendingEvent) return prev;
  return produce(prev, (state) => {
    const ch = state.character;
    const price = fruitValue(id);
    ch.heldFruits.splice(index, 1);
    ch.berries += price;
    pushLog(state, {
      text: `You sell the ${fruitName(id)} to a black-market broker for ${price.toLocaleString('en-US')} ฿. Someone, somewhere, is about to get very dangerous.`,
      tone: 'good',
    });
  });
}

/**
 * Eat a carried fruit. With no fruit yet you gain its power; with one
 * already, your body tears itself apart, as it does for everyone in canon.
 */
export function eatHeldFruit(prev: GameState, index: number): GameState {
  const id = prev.character.heldFruits[index];
  if (id === undefined || !prev.character.alive || prev.pendingEvent) return prev;
  return produce(prev, (state) => {
    const ch = state.character;
    ch.heldFruits.splice(index, 1);
    if (ch.devilFruit === null) {
      eatFruit(state, id);
      pushLog(state, { text: `You eat the ${fruitName(id)}. It tastes horrible. Power floods through you.`, tone: 'story' });
    } else {
      kill(ch, `Ate a second Devil Fruit (${fruitName(id)})`);
      finalizeDeath(state);
    }
  });
}

/** Spend one Ability Score Improvement point on a score (up to 30). */
export function spendAsi(prev: GameState, stat: StatKey): GameState {
  const ch0 = prev.character;
  // Blocked mid-event, like every other action: raising a score could change
  // a check's odds or which choices are shown after the player has seen them.
  if (!ch0.alive || prev.pendingEvent || ch0.asiPoints <= 0 || ch0.stats[stat] >= STAT_MAX) return prev;
  return produce(prev, (state) => {
    const ch = state.character;
    ch.asiPoints -= 1;
    ch.stats[stat] += 1;
    if (ch.stats[stat] >= STAT_MAX) ch.training[stat] = 0;
    else ch.training[stat] = Math.min(ch.training[stat], nextThreshold(ch, stat) - 1);
    pushLog(state, { text: `Ability Score Improvement: ${STAT_NAMES[stat]} rises to ${ch.stats[stat]}.`, tone: 'good' });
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
      const label = STAT_NAMES[stat];
      if (ch.stats[stat] >= STAT_MAX) {
        pushLog(state, { text: `${TRAIN_LABELS[stat]}, but your ${label} is already as high as it can go.` });
      } else {
        // Children train slower. Each point costs more progress the higher the
        // score, and twice as much past the natural limit.
        const [lo, hi] = ch.age < 12 ? CHILD_PROGRESS : ADULT_PROGRESS;
        const wasBelowLimit = ch.stats[stat] < naturalLimit(ch, stat);
        const gained = addTraining(ch, stat, rng.int(lo, hi));
        const brokeLimit = wasBelowLimit === false || ch.stats[stat] > naturalLimit(ch, stat);
        pushLog(
          state,
          gained > 0
            ? {
                text: `${TRAIN_LABELS[stat]}. ${label} rises to ${ch.stats[stat]}!${
                  brokeLimit ? ' You are pushing past your natural limits.' : ''
                }`,
                tone: 'good',
              }
            : { text: `${TRAIN_LABELS[stat]}. (${label} ${ch.training[stat]}/${nextThreshold(ch, stat)})` },
        );
      }
    }
    gainXp(state, id.startsWith('train_') ? XP_PER_TRAINING : XP_PER_ACTION);
    state.rngState = rng.state;
  });
}
