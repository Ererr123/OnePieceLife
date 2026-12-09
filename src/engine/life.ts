import { produce } from 'immer';
import type { Beat, Content, Scene } from '../content/loader';
import { getBirthplace } from '../content/birthplaces';
import { getRace, getVariant } from '../content/races';
import { raceConflict, resolveRace } from '../content/compatibility';
import type { Choice, GameEvent, Outcome } from '../content/schema';
import { fruitName, fruitValue, getDevilFruit } from '../content/devilFruits';
import { DEFAULT_PAST_LIFE, getPastLife } from '../content/pastLives';
import { WILL_OF_D, willOfDConflict } from '../content/willOfD';
import {
  ACTIVITIES_BY_ID,
  availableActivities,
  blockedReason,
  closeMonth,
  doActivity,
  FULL_REST_BONUS,
  getActivity,
  HURT_HEALTH,
  STAT_NAMES,
  SUBJECT_NAMES,
} from './activities';
import { addMonths, compareDates, daysInMonth, formatBirthday, formatSpan, monthsBetween, type GameDate } from './clock';
import { isValidAppearance, rollAppearance } from './appearance';
import { checkConditions } from './conditions';
import { updateMomentum } from './growth';
import { applyEffects, describeEffects, eatFruit, kill } from './effects';
import { pushLog } from './log';
import { displayName, hasFirstAndLastName } from './names';
import { isValidPortrait } from './portrait';
import { Rng } from './rng';
import {
  allocationCost,
  BASE_STAT,
  CREATION_MAX,
  gainXp,
  modifier,
  rollChance,
  STARTING_MAX,
  traitRoll,
  nextThreshold,
  trainingWall,
  XP_PER_ACTION,
  XP_PER_TRAINING,
  XP_PER_YEAR,
  type Roll,
} from './stats';
import { AMBER_LEAD_DEATH_AGE, DEFAULT_BIRTH_YEAR, DEFAULT_START_AGE } from './timeline';
import {
  STAT_KEYS,
  SUBJECTS,
  type ActivityId,
  type Character,
  type ChoiceOutcome,
  type GameState,
  type PendingEvent,
  type MetaState,
  type NewLifeInput,
  type Race,
  type StatKey,
  type Stats,
  type Subjects,
  type Teacher,
} from './types';

export const SAVE_VERSION = 16;
/** Every route starts at START_AGE; a birthplace may override the birth year (see Ohara). */
export const BIRTH_YEAR = DEFAULT_BIRTH_YEAR;
export const START_AGE = DEFAULT_START_AGE;
export { BASE_STAT };
/** Shared pool for birthplace cost + stat allocation. */
export const BASE_CREATION_POINTS = 20;
/** Most extra creation points prestige can add (1 per 5 prestige earned). */
export const MAX_PRESTIGE_POINTS = 15;

export function creationPoints(meta: MetaState): number {
  return BASE_CREATION_POINTS + Math.min(MAX_PRESTIGE_POINTS, Math.floor(meta.totalPrestigeEarned / 5));
}

export function emptyStats(value = 0): Stats {
  return Object.fromEntries(STAT_KEYS.map((k) => [k, value])) as Stats;
}

export function emptySubjects(): Subjects {
  return Object.fromEntries(SUBJECTS.map((k) => [k, 0])) as Subjects;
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
  const gender = birthplace.forcedGender ?? input.gender;
  // A look picked at creation is kept if it fits the race and gender; otherwise it's rolled.
  const appearance =
    input.appearance && isValidAppearance({ race: raceId, gender }, input.appearance)
      ? { ...input.appearance }
      : rollAppearance(input.seed, raceId, gender);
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
  if (input.birthMonth !== undefined && !(Number.isInteger(input.birthMonth) && input.birthMonth >= 1 && input.birthMonth <= 12)) {
    throw new Error('Birth month must be 1–12');
  }
  const maxDay = input.birthMonth === undefined ? 31 : daysInMonth(input.birthMonth);
  if (input.birthDay !== undefined && !(Number.isInteger(input.birthDay) && input.birthDay >= 1 && input.birthDay <= maxDay)) {
    throw new Error(`Birth day must be 1–${maxDay}`);
  }
  // Rolling these before the lifespan (below) would shift every seeded life,
  // so they're set here only when given; otherwise rolled at the end.
  const state: GameState = {
    version: SAVE_VERSION,
    rngState: 0,
    // The life starts on your sixth birthday.
    date: { year, month: input.birthMonth ?? 1 },
    half: 0,
    monthTrained: [],
    character: {
      name: input.name.trim().replace(/\s+/g, ' '),
      age: startAge,
      birthYear,
      birthMonth: input.birthMonth ?? 1,
      birthDay: input.birthDay ?? 1,
      gender,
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
      fatigue: 0,
      morale: 60,
      bedridden: 0,
      momentum: emptyStats(),
      teacher: 'self',
      fights: { won: 0, lost: 0 },
      subjects: emptySubjects(),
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
      // Rolled (when not picked) from the seed on its own dice, so it never shifts the game's.
      appearance,
    },
    worldFlags: {},
    log: [],
    pendingEvent: null,
    eventQueue: [],
    action: DEFAULT_ACTION,
    eventStreak: 0,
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
  if (input.birthMonth === undefined) {
    ch.birthMonth = rng.int(1, 12);
    state.date.month = ch.birthMonth;
  }
  if (input.birthDay === undefined) ch.birthDay = rng.int(1, daysInMonth(ch.birthMonth));
  // A chosen day with a rolled month can't overflow it (no 31 February).
  ch.birthDay = Math.min(ch.birthDay, daysInMonth(ch.birthMonth));
  state.rngState = rng.state;
  const shownName = displayName(ch.name, ch.willOfD);
  pushLog(state, {
    text:
      birthplace.intro?.(shownName) ??
      `${formatBirthday(ch.birthDay, ch.birthMonth, year)}, ${birthplace.name}. At ${startAge} years old, ${shownName} wakes from a fever with memories of another life, and of a story about a boy in a straw hat. The Great Pirate Era has begun. You know how it unfolds... for now.`,
    tone: 'story',
  });
  pushLog(state, {
    text: `In your last life you were ${pastLife.roleByGender?.[ch.gender] ?? pastLife.role}. ${pastLife.recollection} You remember the whole story, right up to the last chapter you read before you died. You have no family in this world. Whoever you become, you choose it yourself.`,
    tone: 'story',
  });
  if (fruit) {
    pushLog(state, {
      text: `Just before the memories came, you ate a strange swirled fruit. Now you recognize it: the ${fruit.name}.${
        fruit.canonUser ? ` In the story you remember, ${fruit.canonUser} ate this fruit. Not anymore.` : ''
      }`,
      tone: 'story',
    });
  }
  return state;
}

/** Cooldowns are in years; every repeatable event waits at least one. */
export function cooldownMonths(e: GameEvent): number {
  return 12 * Math.max(1, e.cooldown);
}

function isEligible(state: GameState, e: GameEvent): boolean {
  const last = state.eventHistory[e.id];
  if (last !== undefined) {
    if (e.once) return false;
    if (monthsBetween(last, state.date) < cooldownMonths(e)) return false;
  }
  if (!checkConditions(state, e.conditions)) return false;
  // An event whose choices are all hidden would leave the player stuck.
  if (e.choices && e.choices.length > 0 && visibleChoices(state, e).length === 0) return false;
  return true;
}

/** Events that can fire on a turn of their own right now (scene beats never do: they aren't in `content.events`). */
export function eligibleEvents(state: GameState, content: Content): GameEvent[] {
  return content.events.filter((e) => isEligible(state, e));
}

function finalizeDeath(state: GameState): void {
  const ch = state.character;
  if (ch.alive && ch.health <= 0) kill(ch, 'Succumbed to your wounds');
  if (!ch.alive) {
    state.pendingEvent = null;
    state.eventQueue = [];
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
  state.eventHistory[event.id] = { ...state.date };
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

// ── Scenes ───────────────────────────────────────────────────────

/**
 * Where a scene flows from beat `index` on: the first beat that isn't a
 * branch and can play (its conditions pass, and it hasn't played yet).
 */
function flowFrom(state: GameState, scene: Scene, index: number): Beat | undefined {
  return scene.beats.slice(index).find((b) => !b.branch && isEligible(state, b));
}

/** The opening this character's life starts with: the first one (in file order) whose conditions pass. */
export function openingFor(state: GameState, content: Content): Scene | undefined {
  return content.scenes.find((s) => s.kind === 'opening' && checkConditions(state, s.conditions) && flowFrom(state, s, 0));
}

/**
 * Plays the life's opening scene, if one fits: the awakening at six
 * (docs/design/02-openings.md). Time doesn't pass until it's over.
 */
export function startOpening(prev: GameState, content: Content): GameState {
  if (prev.pendingEvent || !prev.character.alive) return prev;
  const opening = openingFor(prev, content);
  if (!opening) return prev;
  return produce(prev, (state) => {
    fireEvent(state, flowFrom(state, opening, 0)!);
    finalizeDeath(state);
  });
}

/**
 * Starts any scene now, ignoring the scene's own conditions (Event Workshop).
 * An overlay scene plays each of its beats that fits the character.
 */
export function forceScene(prev: GameState, content: Content, sceneId: string): GameState {
  const scene = content.scenesById.get(sceneId);
  if (!scene) return prev;
  return produce(prev, (state) => {
    state.pendingEvent = null;
    state.eventQueue = [];
    if (scene.kind === 'overlay') state.eventQueue.push(...scene.beats.filter((b) => isEligible(state, b)).map((b) => b.id));
    else {
      const first = flowFrom(state, scene, 0);
      if (first) fireEvent(state, first);
    }
    drainQueue(state, content);
    finalizeDeath(state);
  });
}

/** Overlay beats that fit this character and haven't played yet. */
function overlayBeats(state: GameState, content: Content): string[] {
  return content.scenes
    .filter((s) => s.kind === 'overlay' && checkConditions(state, s.conditions))
    .flatMap((s) => s.beats.filter((b) => isEligible(state, b)).map((b) => b.id));
}

/**
 * Mutates a draft: after a choice in `beat`, queues where its scene goes,
 * ahead of anything else: the `next:` beat if there is one (or, if that
 * can't play, the flow after it), else the following beat. Leaving an
 * opening's first beat also slots in the overlays (each plays once).
 * Overlay beats just hand back to the scene they interrupted.
 */
function continueScene(state: GameState, content: Content, beat: Beat, next: string | undefined): void {
  const scene = content.scenesById.get(beat.scene);
  if (!scene || scene.kind === 'overlay') return;
  const jump = next ? content.beats.get(next) : undefined;
  const target =
    jump && isEligible(state, jump) ? jump : flowFrom(state, scene, scene.beats.indexOf(jump ?? beat) + 1);
  const queue = scene.kind === 'opening' ? overlayBeats(state, content) : [];
  if (target) queue.push(target.id);
  state.eventQueue.unshift(...queue);
}

// ── The turn ─────────────────────────────────────────────────────

/** Turns per month: two two-week blocks, one activity each. */
export const TURNS_PER_MONTH = 2;
/** Chance a turn has a random event (story events don't need it): about a third of months have one. */
export const RANDOM_EVENT_CHANCE = 0.175;
/** A turn shows at most this many events; leftover story events wait for the next. */
export const MAX_EVENTS_PER_TURN = 1;
/** After this many turns in a row with events, the random chance halves. */
export const QUIET_AFTER = 4;

/** The random-event chance this turn: halved in childhood, halved again after busy turns. */
export function randomEventChance(state: GameState): number {
  let p = RANDOM_EVENT_CHANCE;
  if (lifePhase(state.character) === 'childhood') p /= 2;
  if (state.eventStreak >= QUIET_AFTER) p /= 2;
  return p;
}

export type LifePhase = 'childhood' | 'youth' | 'adult' | 'elder';

/** Childhood 6–11, youth 12–15, adult 16+, elder from 50 (later for the long-lived). */
export function lifePhase(ch: Character): LifePhase {
  if (ch.age < 12) return 'childhood';
  if (ch.age < 16) return 'youth';
  // Lifespans are rolled around 75; a longer one pushes old age back.
  if (ch.age >= Math.max(50, Math.round(ch.lifespan * 0.65))) return 'elder';
  return 'adult';
}

/** What one turn did, for autopilot's stop rules and summary. */
interface TurnReport {
  activities: ActivityId[];
  events: number;
  birthday: boolean;
  /** Log length when the calendar turned: later entries belong to the new month (the birthday). */
  logAtTurn: number;
  /** Hurt in a fight this turn. */
  injured: boolean;
  /** This turn closed the month (the calendar turned). */
  monthEnded: boolean;
}

/**
 * Mutates a draft: one two-week turn: the turn's activity, the world (nothing yet),
 * events; then, if it closes the month, momentum and the month's healing, and the
 * calendar turns and the birthday checks run if it's your birth month.
 */
function runTurn(state: GameState, content: Content, rng: Rng): TurnReport {
  const ch = state.character;
  const report: TurnReport = { activities: [], events: 0, birthday: false, logAtTurn: 0, injured: false, monthEnded: false };

  const bedridden = ch.bedridden > 0;
  if (bedridden) {
    ch.bedridden -= 1;
    pushLog(state, { text: 'You spend these two weeks in bed, recovering.' });
  }
  // advance() only runs a turn whose action is possible (or one spent in bed).
  const id = bedridden ? 'rest' : state.action;
  const result = doActivity(state, rng, id);
  report.activities.push(id);
  if (result.trained && !state.monthTrained.includes(result.trained)) state.monthTrained.push(result.trained);
  if (result.injured) report.injured = true;
  gainXp(state, id.startsWith('train_') ? XP_PER_TRAINING : XP_PER_ACTION);
  if (id === 'rest' && ch.health > 0) ch.health = Math.min(100, ch.health + FULL_REST_BONUS);
  // A fight can be the end of you (collapse already sets its own cause of death).
  if (ch.alive && ch.health <= 0) kill(ch, id === 'spar' ? 'Killed in a sparring match' : 'Beaten to death in a street fight');

  if (ch.alive && ch.health > 0) report.events = runEventCheck(state, content, rng);
  const monthEnds = state.half === 1;
  if (monthEnds && ch.alive && ch.health > 0) {
    updateMomentum(ch, new Set(state.monthTrained));
    state.monthTrained = [];
    closeMonth(state);
  }

  report.logAtTurn = state.log.length;
  // A death mid-month stops the calendar there, so the date is when you died.
  if (!ch.alive || ch.health <= 0) return report;
  if (!monthEnds) {
    state.half = 1;
    return report;
  }
  state.half = 0;
  report.monthEnded = true;
  state.date = addMonths(state.date, 1);
  if (state.date.month === ch.birthMonth) {
    birthday(state, rng);
    report.birthday = true;
  }
  return report;
}

/** Mutates a draft: picks events (story first) and fires them. Returns how many fired. */
function runEventCheck(state: GameState, content: Content, rng: Rng): number {
  // Random events are only looked at when the roll comes up, since checking
  // every event's conditions each turn is most of a turn's cost.
  const story = content.events.filter((e) => e.priority && isEligible(state, e));
  const picked: GameEvent[] = [];
  while (picked.length < MAX_EVENTS_PER_TURN && story.length > 0) {
    const e = rng.weighted(story, (x) => x.weight);
    if (!e) break;
    picked.push(e);
    story.splice(story.indexOf(e), 1);
  }
  if (picked.length < MAX_EVENTS_PER_TURN && rng.chance(randomEventChance(state))) {
    const e = rng.weighted(
      content.events.filter((x) => !x.priority && isEligible(state, x)),
      (x) => x.weight,
    );
    if (e) picked.push(e);
  }
  state.eventStreak = picked.length > 0 ? state.eventStreak + 1 : 0;

  let fired = 0;
  for (const e of picked) {
    if (state.pendingEvent) {
      // Waits until the player answers the pending one (resolveChoice).
      state.eventQueue.push(e.id);
      fired++;
    } else if (fired === 0 || isEligible(state, e)) {
      fireEvent(state, e);
      fired++;
    }
    if (!state.character.alive || state.character.health <= 0) break;
  }
  return fired;
}

/** Mutates a draft: fires queued events until one needs an answer. */
function drainQueue(state: GameState, content: Content): void {
  while (!state.pendingEvent && state.eventQueue.length > 0 && state.character.alive) {
    const e = content.eventsById.get(state.eventQueue.shift()!);
    if (e && isEligible(state, e)) fireEvent(state, e);
  }
}

/** Mutates a draft: a year older, with everything that used to happen once a year. */
function birthday(state: GameState, rng: Rng): void {
  const ch = state.character;
  ch.age += 1;
  gainXp(state, XP_PER_YEAR);
  // Amber Lead Syndrome is fatal unless an event cures it (clears the flag).
  const amberLead = !!ch.flags.amber_lead_syndrome;
  if (amberLead && ch.age >= AMBER_LEAD_DEATH_AGE) {
    kill(ch, 'Amber Lead Syndrome');
    return;
  }
  if (ch.age > ch.lifespan && rng.chance((ch.age - ch.lifespan) * 0.12)) {
    kill(ch, 'Old age');
    return;
  }
  pushLog(state, { text: `You turn ${ch.age}.` });
  if (amberLead) {
    const left = AMBER_LEAD_DEATH_AGE - ch.age;
    pushLog(state, {
      text: `The white patches of Amber Lead Syndrome spread. Without a cure, you have ${left} year${left === 1 ? '' : 's'} left.`,
      tone: 'bad',
    });
  }
}

// ── Advancing time (Next and autopilot) ──────────────────────────

export type AdvanceMode =
  /** This many two-week turns (the Next button is one). */
  | { kind: 'turns'; count: number }
  /** Until the calendar has turned this many times (from mid-month, the first ends the month). */
  | { kind: 'months'; count: number }
  /** Until anything in STOP_REASONS happens (at most AUTOPILOT_LIMIT turns). */
  | { kind: 'event' }
  /** Until the start of this month. */
  | { kind: 'date'; date: GameDate }
  | { kind: 'birthday' };

/** Why time stopped: the target was reached, or something needs the player. */
export type StopReason =
  | 'done'
  | 'dead'
  | 'event'
  | 'injured'
  | 'collapsed'
  | 'hurt'
  | 'asi'
  | 'unlocked'
  | 'blocked'
  | 'limit';

export const STOP_MESSAGES: Record<StopReason, string> = {
  done: '',
  dead: 'Your life has ended.',
  event: 'Something happened.',
  injured: 'You were hurt in a fight.',
  collapsed: 'You collapsed from exhaustion.',
  hurt: `You're badly hurt.`,
  asi: 'You have an Ability Score Improvement to spend.',
  unlocked: 'Something new is open to you.',
  blocked: `You can't do that right now. Pick something else.`,
  limit: 'Nothing happened for ten years; autopilot paused.',
};

/** "Until something happens" gives up after this many turns (ten years). */
export const AUTOPILOT_LIMIT = 240;

export interface AdvanceResult {
  state: GameState;
  /** Two-week turns played. */
  turns: number;
  /** Times the calendar turned to a new month. */
  months: number;
  stop: StopReason;
}

function isTargetReached(mode: AdvanceMode, s: GameState, turns: number, months: number): boolean {
  switch (mode.kind) {
    case 'turns':
      return turns >= Math.max(1, Math.floor(mode.count));
    case 'months':
      return months >= Math.max(1, Math.floor(mode.count));
    case 'date':
      return compareDates(s.date, mode.date) >= 0;
    case 'birthday':
      return turns >= 12 * TURNS_PER_MONTH;
    case 'event':
      return turns >= AUTOPILOT_LIMIT;
  }
}

function turnStopReason(
  ch: Character,
  report: TurnReport,
  before: { asi: number; health: number; open: number; bedridden: number },
  mode: AdvanceMode,
): StopReason | null {
  if (ch.health <= 0 || !ch.alive) return 'dead';
  if (report.events > 0) return 'event';
  if (report.injured) return 'injured';
  if (ch.bedridden > before.bedridden) return 'collapsed';
  if (ch.health < HURT_HEALTH && before.health >= HURT_HEALTH) return 'hurt';
  if (ch.asiPoints > before.asi) return 'asi';
  if (availableActivities(ch).length > before.open) return 'unlocked';
  if (mode.kind === 'birthday' && report.birthday) return 'done';
  return null;
}

/**
 * Lets turns pass, doing the chosen action, until the mode's target or until something
 * needs the player (docs/design/01, "Autopilot"). The turns collapse into one
 * summary line in the log.
 */
export function advance(prev: GameState, content: Content, mode: AdvanceMode): AdvanceResult {
  if (!prev.character.alive || prev.pendingEvent) return { state: prev, turns: 0, months: 0, stop: 'done' };
  let turns = 0;
  let months = 0;
  let stop: StopReason = 'done';

  const state = produce(prev, (s) => {
    const rng = new Rng(s.rngState);
    const ch = s.character;
    // Quiet turns are summed up in chunks; a chunk ends where a turn logs
    // something of its own (an event, a birthday), so the log reads in order.
    let chunkFrom = s.date;
    let chunkHalf = s.half;
    let chunkStart = snapshot(ch);
    // One turn's line needs no date of its own (the stamp says "Mar 1509 · wk 1–2"); longer chunks name their months.
    const when = (to: GameDate) => (chunkDone.length === 1 ? null : formatSpan(chunkFrom, to));
    const turnStamp = () => (chunkDone.length === 1 ? { half: chunkHalf } : {});
    let chunkDone: ActivityId[] = [];
    let lastDate = s.date;
    while (!isTargetReached(mode, s, turns, months)) {
      // An action you can't do (too hurt, too young) waits for the player to pick another.
      if (ch.bedridden === 0 && blockedReason(ch, s.action)) {
        stop = 'blocked';
        break;
      }
      const turnDate = s.date;
      const turnHalf = s.half;
      const firstHalf = s.half === 0;
      lastDate = turnDate;
      const turnStart = snapshot(ch);
      const logBefore = s.log.length;
      const before = {
        asi: ch.asiPoints,
        health: ch.health,
        open: availableActivities(ch).length,
        bedridden: ch.bedridden,
      };
      const report = runTurn(s, content, rng);
      turns++;
      if (report.monthEnded) months++;
      // Something logged during the turn ends the chunk before this turn;
      // something logged as the calendar turned (a birthday) ends it after.
      // (A shorter log means it was trimmed this turn; the chunk just runs on.)
      const trimmed = s.log.length < logBefore;
      if (!trimmed && report.logAtTurn > logBefore && chunkDone.length > 0) {
        // The chunk ended with the previous turn: earlier this month, or last month.
        const to = firstHalf ? addMonths(turnDate, -1) : turnDate;
        s.log.splice(logBefore, 0, {
          year: to.year,
          month: to.month,
          ...turnStamp(),
          age: turnStart.age,
          text: summarize(when(to), chunkDone, chunkStart, turnStart),
        });
        chunkFrom = turnDate;
        chunkHalf = turnHalf;
        chunkStart = turnStart;
        chunkDone = [];
        report.logAtTurn++;
      }
      chunkDone.push(...report.activities);
      if (!trimmed && s.log.length > report.logAtTurn) {
        s.log.splice(report.logAtTurn, 0, {
          year: turnDate.year,
          month: turnDate.month,
          ...turnStamp(),
          age: turnStart.age,
          // A birthday changes nothing the summary counts, so the stats are as at the turn.
          text: summarize(when(turnDate), chunkDone, chunkStart, snapshot(ch)),
        });
        chunkFrom = s.date;
        chunkHalf = s.half;
        chunkStart = snapshot(ch);
        chunkDone = [];
      }
      const reason = turnStopReason(ch, report, before, mode);
      if (reason !== null) {
        stop = reason;
        break;
      }
    }
    if (stop === 'done' && mode.kind === 'event' && turns >= AUTOPILOT_LIMIT) stop = 'limit';
    if (chunkDone.length > 0) {
      pushLog(s, { ...turnStamp(), text: summarize(when(lastDate), chunkDone, chunkStart, snapshot(ch)) }, lastDate);
    }
    s.rngState = rng.state;
    finalizeDeath(s);
  });
  return { state, turns, months, stop };
}

/** One two-week turn (the Next button). */
export function advanceTurn(prev: GameState, content: Content): GameState {
  return advance(prev, content, { kind: 'turns', count: 1 }).state;
}

/** To the end of the month: two turns from its start, one from mid-month. */
export function advanceMonth(prev: GameState, content: Content): GameState {
  return advance(prev, content, { kind: 'months', count: 1 }).state;
}

const STAT_SHORT: Record<StatKey, string> = {
  strength: 'STR',
  agility: 'AGI',
  endurance: 'END',
  intellect: 'INT',
  charisma: 'CHA',
  willpower: 'WIL',
};

interface Snapshot {
  age: number;
  stats: Stats;
  subjects: Subjects;
  berries: number;
  fights: { won: number; lost: number };
}

function snapshot(ch: Character): Snapshot {
  return { age: ch.age, stats: { ...ch.stats }, subjects: { ...ch.subjects }, berries: ch.berries, fights: { ...ch.fights } };
}

/** "Trained Strength. +1 STR" for one turn or, over several, "Mar–Aug 1509: trained Strength and did odd jobs. +2 STR, +3,400 ฿" */
function summarize(when: string | null, done: ActivityId[], start: Snapshot, end: Snapshot): string {
  const counts = new Map<ActivityId, number>();
  for (const id of done) counts.set(id, (counts.get(id) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const verbs = top.map(([id]) => getActivity(id).done);
  if (counts.size > top.length) verbs.push('more');
  const what = verbs.length > 1 ? `${verbs.slice(0, -1).join(', ')} and ${verbs.at(-1)}` : (verbs[0] ?? 'got by');

  const won = end.fights.won - start.fights.won;
  const fought = won + end.fights.lost - start.fights.lost;
  const record = fought > 0 ? `, winning ${won} of ${fought} fight${fought === 1 ? '' : 's'}` : '';

  const changes: string[] = [];
  for (const k of STAT_KEYS) {
    const d = end.stats[k] - start.stats[k];
    if (d !== 0) changes.push(`${d > 0 ? '+' : '−'}${Math.abs(d)} ${STAT_SHORT[k]}`);
  }
  for (const k of SUBJECTS) {
    const d = end.subjects[k] - start.subjects[k];
    if (d !== 0) changes.push(`${d > 0 ? '+' : '−'}${Math.abs(d)} ${SUBJECT_NAMES[k].toLowerCase()}`);
  }
  const money = end.berries - start.berries;
  if (money !== 0) changes.push(`${money > 0 ? '+' : '−'}${Math.abs(money).toLocaleString('en-US')} ฿`);
  const line = when ? `${when}: ${what}` : what.charAt(0).toUpperCase() + what.slice(1);
  return `${line}${record}.${changes.length ? ` ${changes.join(', ')}` : ''}`;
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
      drainQueue(s, content);
      finalizeDeath(s);
    });
  }
  const choice = visibleChoices(prev, event)[choiceIndex];
  if (!choice) return prev;

  return produce(prev, (state) => {
    const rng = new Rng(state.rngState);
    let outcome: Outcome;
    let tag = '';
    let result: ChoiceOutcome['result'];
    if (choice.check) {
      const ok = force ? force === 'success' : rng.chance(checkChance(state, choice.check));
      outcome = ok ? choice.check.success : choice.check.failure;
      tag = ok ? ' [success]' : ' [failure]';
      result = ok ? 'success' : 'failure';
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
    const beat = content.beats.get(event.id);
    if (beat && state.character.alive) continueScene(state, content, beat, outcome.next);
    drainQueue(state, content);
    finalizeDeath(state);
    // Whatever comes straight after (the scene's next beat) shows what this choice did.
    // (Read it fresh: TypeScript still thinks it's the null set above.)
    const next = state.pendingEvent as PendingEvent | null;
    if (next && (outcome.text || fx || result)) {
      next.previous = { choice: choice.text, ...(result ? { result } : {}), text: outcome.text, effects: fx };
    }
  });
}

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

/** Spend one Ability Score Improvement point on a score (up to its training wall). */
export function spendAsi(prev: GameState, stat: StatKey): GameState {
  const ch0 = prev.character;
  // Blocked mid-event, like every other action: raising a score could change
  // a check's odds or which choices are shown after the player has seen them.
  if (!ch0.alive || prev.pendingEvent || ch0.asiPoints <= 0 || ch0.stats[stat] >= trainingWall(ch0, stat)) return prev;
  return produce(prev, (state) => {
    const ch = state.character;
    ch.asiPoints -= 1;
    ch.stats[stat] += 1;
    if (ch.stats[stat] >= trainingWall(ch, stat)) ch.training[stat] = 0;
    else ch.training[stat] = Math.min(ch.training[stat], nextThreshold(ch, stat) - 1);
    pushLog(state, { text: `Ability Score Improvement: ${STAT_NAMES[stat]} rises to ${ch.stats[stat]}.`, tone: 'good' });
  });
}

// ── Planning ─────────────────────────────────────────────────────

export { ACTIVITIES, availableActivities } from './activities';

/** What a new life starts out doing. */
export const DEFAULT_ACTION: ActivityId = 'live';

/** Choose what to do these two weeks. Something you can't do right now is refused. */
export function setAction(prev: GameState, id: ActivityId): GameState {
  const ch = prev.character;
  if (!ch.alive || prev.action === id || !ACTIVITIES_BY_ID.has(id) || blockedReason(ch, id)) return prev;
  return produce(prev, (s) => {
    s.action = id;
  });
}

/**
 * Join a dojo or leave it. Masters and legends can't be picked: they come
 * through people and the story (Phase 7). A dojo is free.
 */
export function setTeacher(prev: GameState, teacher: Teacher): GameState {
  const ch = prev.character;
  if (!ch.alive || ch.teacher === teacher || (teacher !== 'self' && teacher !== 'dojo')) return prev;
  if (ch.teacher !== 'self' && ch.teacher !== 'dojo') return prev;
  return produce(prev, (s) => {
    s.character.teacher = teacher;
    if (teacher === 'self' && s.action === 'spar') s.action = 'rest';
  });
}


