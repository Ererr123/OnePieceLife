/**
 * What you do with each two-week turn, and what the month's end does on its own
 * (docs/design/01-time-and-turns.md#activities, 09-economy.md).
 */
import { BEDRIDDEN_TURNS, PARTNER_SHARE, REGIMEN_PARTNER, spar, streetFight, trainingMultiplier } from './growth';
import { pushLog } from './log';
import type { Rng } from './rng';
import { addTraining, ADULT_PROGRESS, CHILD_PROGRESS, naturalLimit, trainingWall } from './stats';
import { kill } from './effects';
import {
  STAT_KEYS,
  SUBJECTS,
  type ActivityId,
  type Character,
  type GameState,
  type StatKey,
  type Subject,
} from './types';

export interface ActivityDef {
  id: ActivityId;
  /** Button / menu text. */
  label: string;
  /** Past tense for autopilot summaries ("trained Strength"). */
  done: string;
  group: 'train' | 'fight' | 'study' | 'work' | 'life';
  minAge: number;
  /** Needs a teacher (a dojo, for now). */
  needsTeacher?: boolean;
  /** Fatigue a turn adds (negative recovers). The whole change: nothing recovers on its own. */
  fatigue: number;
  /** Morale added (negative lowers). */
  morale: number;
  /** Hard on the body: can't be done while badly hurt. */
  strenuous: boolean;
}

export const STAT_NAMES: Record<StatKey, string> = {
  strength: 'Strength',
  agility: 'Agility',
  endurance: 'Endurance',
  intellect: 'Intellect',
  charisma: 'Charisma',
  willpower: 'Willpower',
};

/** Each training activity is a regimen: its own score, plus half for a second (engine/growth.ts). */
export const TRAIN_LABELS: Record<StatKey, string> = {
  strength: 'Strength drills',
  agility: 'Speed drills',
  endurance: 'Conditioning',
  intellect: 'Study charts',
  charisma: 'Talk to sailors',
  willpower: 'Meditation',
};

export const SUBJECT_NAMES: Record<Subject, string> = {
  navigation: 'Navigation',
  medicine: 'Medicine',
  shipwrighting: 'Shipwrighting',
  cooking: 'Cooking',
  history: 'History',
  engineering: 'Engineering',
  cartography: 'Cartography',
  music: 'Music',
  law: 'Law and politics',
  sea_lore: 'Sea lore',
};

export const ACTIVITIES: ActivityDef[] = [
  ...STAT_KEYS.map(
    (k): ActivityDef => ({
      id: `train_${k}`,
      label: `${TRAIN_LABELS[k]} (${STAT_NAMES[k]} + ${STAT_NAMES[REGIMEN_PARTNER[k]]})`,
      done: `trained ${STAT_NAMES[k]}`,
      group: 'train',
      minAge: 0,
      // Steady training never tires you: fights and heavy work are where fatigue bites.
      fatigue: 0,
      morale: -1,
      strenuous: true,
    }),
  ),
  ...SUBJECTS.map(
    (k): ActivityDef => ({
      id: `study_${k}`,
      label: `Study ${SUBJECT_NAMES[k].toLowerCase()}`,
      done: `studied ${SUBJECT_NAMES[k].toLowerCase()}`,
      group: 'study',
      minAge: 0,
      fatigue: 0,
      morale: -1,
      strenuous: false,
    }),
  ),
  {
    id: 'street_fights',
    label: 'Street fights',
    done: 'got into street fights',
    group: 'fight',
    minAge: 12,
    fatigue: 10,
    morale: 0,
    strenuous: true,
  },
  {
    id: 'spar',
    label: 'Spar at the dojo',
    done: 'sparred at the dojo',
    group: 'fight',
    minAge: 0,
    fatigue: 2,
    morale: 1,
    strenuous: true,
    needsTeacher: true,
  },
  { id: 'odd_jobs', label: 'Odd jobs', done: 'did odd jobs', group: 'work', minAge: 8, fatigue: 0, morale: -2, strenuous: true },
  { id: 'work', label: 'Work at the docks', done: 'worked at the docks', group: 'work', minAge: 10, fatigue: 4, morale: -2, strenuous: true },
  { id: 'live', label: 'Live a little', done: 'lived a little', group: 'life', minAge: 0, fatigue: -20, morale: 12, strenuous: false },
  { id: 'rest', label: 'Rest', done: 'rested', group: 'life', minAge: 0, fatigue: -40, morale: 2, strenuous: false },
];

export const ACTIVITIES_BY_ID = new Map(ACTIVITIES.map((a) => [a.id, a]));

export function getActivity(id: ActivityId): ActivityDef {
  const a = ACTIVITIES_BY_ID.get(id);
  if (!a) throw new Error(`Unknown activity: ${id}`);
  return a;
}

/** Below this health, strenuous activities can't be done. */
export const HURT_HEALTH = 30;
/** Above this fatigue, training gives half progress. */
export const TIRED_FATIGUE = 70;
/** At this fatigue, training gives a quarter of its progress (diminishing returns, not a ban). */
export const EXHAUSTED_FATIGUE = 85;
/** Below this morale, training gives a point less progress. */
export const LOW_MORALE = 25;
/** Health back per turn of rest, and the extra for a turn spent doing nothing but rest. */
export const REST_HEALTH = 8;
export const FULL_REST_BONUS = 3;
/** Health lost when you collapse from exhaustion. */
export const COLLAPSE_DAMAGE = 10;

export function clamp100(n: number): number {
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** Whether your age and circumstances allow an activity at all (other gates come with later phases). */
export function isOpen(ch: Character, a: ActivityDef): boolean {
  return ch.age >= a.minAge && !(a.needsTeacher && ch.teacher === 'self');
}

/** Activities open to you now. */
export function availableActivities(ch: Character): ActivityDef[] {
  return ACTIVITIES.filter((a) => isOpen(ch, a));
}

/** Why you can't do this right now, or null if you can. Being tired never blocks: it just pays less. */
export function blockedReason(ch: Character, id: ActivityId): string | null {
  const a = ACTIVITIES_BY_ID.get(id);
  if (!a) return 'Unknown activity.';
  if (ch.age < a.minAge) return `Open from age ${a.minAge}.`;
  if (a.needsTeacher && ch.teacher === 'self') return 'You need a dojo to spar at.';
  if (a.strenuous && ch.health < HURT_HEALTH) return `You're too badly hurt (health under ${HURT_HEALTH}). Rest or take it easy until you heal.`;
  return null;
}

/** Whether you can do this right now. */
export function canDo(ch: Character, id: ActivityId): boolean {
  return blockedReason(ch, id) === null;
}

/** What a turn did, for the month's bookkeeping. */
export interface ActivityResult {
  /** The regimen trained, for momentum. */
  trained?: StatKey;
  /** Hurt in a fight. */
  injured?: boolean;
}

/** Share of a training roll that work puts into the body. */
export const WORK_SPILLOVER: Partial<Record<ActivityId, Partial<Record<StatKey, number>>>> = {
  work: { strength: 0.3, endurance: 0.3 },
  odd_jobs: { agility: 0.2, endurance: 0.2 },
};

/** One turn's base training roll: slower for children, worse when tired or low. */
function trainingRoll(ch: Character, rng: Rng): number {
  const [lo, hi] = ch.age < 12 ? CHILD_PROGRESS : ADULT_PROGRESS;
  let progress = rng.int(lo, hi);
  // Diminishing returns: tired halves it, exhausted quarters it.
  if (ch.fatigue >= EXHAUSTED_FATIGUE) progress = Math.max(1, Math.floor(progress / 4));
  else if (ch.fatigue > TIRED_FATIGUE) progress = Math.max(1, Math.floor(progress / 2));
  if (ch.morale < LOW_MORALE) progress = Math.max(1, progress - 1);
  return progress;
}

/** Mutates a draft: trains one score and logs it reaching the natural limit or the wall. */
function train(state: GameState, stat: StatKey, progress: number): void {
  const ch = state.character;
  const wall = trainingWall(ch, stat);
  const before = ch.stats[stat];
  addTraining(ch, stat, progress);
  if (ch.stats[stat] === before) return;
  if (ch.stats[stat] >= wall) {
    pushLog(state, {
      text: `${STAT_NAMES[stat]} rises to ${ch.stats[stat]}: as far as training alone can take it. Going further will take fighting people stronger than you.`,
      tone: 'good',
    });
  } else if (ch.stats[stat] > naturalLimit(ch, stat)) {
    pushLog(state, {
      text: `${STAT_NAMES[stat]} rises to ${ch.stats[stat]}. You are pushing past your natural limits.`,
      tone: 'good',
    });
  }
}

/**
 * Mutates a draft: does two weeks of an activity. Routine results are
 * left to the autopilot summary; only notable things are logged here (breaking a
 * natural limit, an injury, collapsing).
 */
export function doActivity(state: GameState, rng: Rng, id: ActivityId): ActivityResult {
  const ch = state.character;
  const def = getActivity(id);
  const child = ch.age < 12;
  const result: ActivityResult = {};

  if (def.group === 'train') {
    // A regimen: its own score in full, a second at half, both multiplied by
    // your teacher, momentum and morale (engine/growth.ts).
    const stat = id.slice('train_'.length) as StatKey;
    const partner = REGIMEN_PARTNER[stat];
    const roll = trainingRoll(ch, rng);
    const main = Math.round(roll * trainingMultiplier(ch, stat, stat));
    const second = Math.max(1, Math.round(roll * PARTNER_SHARE * trainingMultiplier(ch, partner, stat)));
    train(state, stat, main);
    train(state, partner, second);
    result.trained = stat;
  } else if (id === 'street_fights') {
    result.injured = streetFight(state, rng).injury > 0;
  } else if (id === 'spar') {
    result.injured = spar(state, rng).injury > 0;
  } else if (def.group === 'study') {
    const subject = id.slice('study_'.length) as Subject;
    ch.subjects[subject] = Math.min(100, ch.subjects[subject] + (child ? rng.int(1, 3) : rng.int(2, 4)));
    addTraining(ch, 'intellect', 1);
  } else if (id === 'odd_jobs') {
    ch.berries += rng.int(5, 25) * 100;
  } else if (id === 'work') {
    ch.berries += rng.int(25, 100) * 100;
  } else if (id === 'rest') {
    ch.health = Math.min(100, ch.health + REST_HEALTH);
  }

  // Hauling crates and running errands build the body a little too.
  const spill = WORK_SPILLOVER[id];
  if (spill) {
    const roll = trainingRoll(ch, rng);
    for (const [k, share] of Object.entries(spill) as [StatKey, number][]) train(state, k, Math.round(roll * share));
  }

  ch.fatigue = clamp100(ch.fatigue + def.fatigue);
  ch.morale = clamp100(ch.morale + def.morale);
  if (ch.fatigue >= 100 && ch.bedridden === 0 && ch.health > 0) collapse(state);
  return result;
}

function collapse(state: GameState): void {
  const ch = state.character;
  ch.health = Math.max(0, ch.health - COLLAPSE_DAMAGE);
  if (ch.health <= 0) {
    kill(ch, 'Collapsed from exhaustion');
    return;
  }
  ch.bedridden = BEDRIDDEN_TURNS;
  pushLog(state, {
    text: 'You push yourself too far and collapse from exhaustion. You will spend the next month in bed.',
    tone: 'bad',
  });
}

// ── The month's end ──────────────────────────────────────────────

/** Health that comes back on its own each month. */
export const MONTHLY_HEALING = 2;

/** Mutates a draft: what the month's end does on its own: a little healing, and morale drifting back toward 50. */
export function closeMonth(state: GameState): void {
  const ch = state.character;
  ch.health = Math.min(100, ch.health + MONTHLY_HEALING);
  ch.morale = clamp100(ch.morale + (50 - ch.morale) * 0.1);
}
