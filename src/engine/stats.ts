import { DEVIL_FRUITS_BY_ID } from '../content/devilFruits';
import { getRace, getVariant } from '../content/races';
import { WILL_OF_D } from '../content/willOfD';
import { pushLog } from './log';
import { STAT_KEYS, type Character, type GameState, type StatKey, type Stats } from './types';

/*
 * D&D-style ability scores on a 1–30 scale:
 *   10 = an ordinary adult, 20 = the human peak, 21–30 = monsters (Garp, Kaido).
 * Training is quick up to your natural limit (20, raised by some races, the
 * Will of D. and some fruits), slow past it, and stops at the training wall
 * five points higher. Beyond the wall only fights against stronger opponents
 * and events can take you (docs/design/15-growth.md). 30 is the absolute maximum.
 */
export const STAT_MIN = 1;
export const STAT_MAX = 30;
/** Natural limit for an ordinary human; training past it is slower. */
export const HUMAN_CAP = 20;
/** Every score starts here before creation points. */
export const BASE_STAT = 8;
/** Highest score creation points can buy (before race/birthplace bonuses). */
export const CREATION_MAX = 15;
/** Highest any score can start at once every bonus is added (as in 5e). */
export const STARTING_MAX = 17;

/** 5e point-buy: costs rise past 13 so dumping everything into one score is expensive. */
const POINT_BUY: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

/** Creation points needed to raise a score from BASE_STAT to `score`. */
export function pointBuyCost(score: number): number {
  const cost = POINT_BUY[score];
  if (cost === undefined) throw new Error(`Scores can only be bought from ${BASE_STAT} to ${CREATION_MAX}`);
  return cost;
}

/** Total creation points for an allocation (points added on top of BASE_STAT per score). */
export function allocationCost(allocation: Stats): number {
  return STAT_KEYS.reduce((sum, k) => sum + pointBuyCost(BASE_STAT + allocation[k]), 0);
}

/** Creation points the next +1 on a score would cost, or null at the creation maximum. */
export function nextPointCost(allocated: number): number | null {
  const score = BASE_STAT + allocated;
  if (score >= CREATION_MAX) return null;
  return pointBuyCost(score + 1) - pointBuyCost(score);
}

export function modifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatModifier(score: number): string {
  const m = modifier(score);
  return m >= 0 ? `+${m}` : `−${-m}`;
}

/** Where training starts to slow down for this score (race, Will of D. and some fruits raise it). */
export function naturalLimit(ch: Character, stat: StatKey): number {
  const race = getRace(ch.race);
  const variant = race.variants?.some((v) => v.id === ch.raceVariant) ? getVariant(ch.race, ch.raceVariant) : null;
  const bonus =
    (race.capBonus?.[stat] ?? 0) + (variant?.capBonus?.[stat] ?? 0) + (ch.willOfD ? (WILL_OF_D.capBonus[stat] ?? 0) : 0) +
    ((ch.devilFruit !== null && DEVIL_FRUITS_BY_ID.get(ch.devilFruit)?.capBonus?.[stat]) || 0);
  return Math.min(STAT_MAX, HUMAN_CAP + bonus);
}

/** Training progress per half-month session: [min, max] for children (under 12) and adults. */
export const CHILD_PROGRESS = [2, 4] as const;
export const ADULT_PROGRESS = [3, 6] as const;
/**
 * Progress per point is the score times this, up to the natural limit: about
 * 19 Strength by 12 and the human peak (20) by 15 for a focused trainer.
 */
export const TRAINING_SCALE = 3;
/** Past the natural limit, the score times this: a few points over many years. */
export const LIMIT_BREAK_SCALE = 8;
/** How far past the natural limit training (and ASIs) can take a score. */
export const WALL_ABOVE_LIMIT = 5;

/** Training progress needed to go from `score` to `score + 1`, given the natural limit. */
export function trainingThreshold(score: number, limit: number = HUMAN_CAP): number {
  return Math.max(4, score) * (score >= limit ? LIMIT_BREAK_SCALE : TRAINING_SCALE);
}

/** The highest training and ASIs can take this score: natural limit + 5 (25 for a human), at most 30. */
export function trainingWall(ch: Character, stat: StatKey): number {
  return Math.min(STAT_MAX, naturalLimit(ch, stat) + WALL_ABOVE_LIMIT);
}

// ── Levels ───────────────────────────────────────────────────────

/** XP needed to reach each level (index 0 = level 1): the 5e table ÷ 20. */
export const XP_TABLE = [
  0, 15, 45, 135, 325, 700, 1150, 1700, 2400, 3200, 4250, 5000, 6000, 7000, 8250, 9750, 11250, 13250, 15250,
  17750,
] as const;
export const MAX_LEVEL = XP_TABLE.length;
/** Levels that grant an Ability Score Improvement (+2 to spend), as in 5e. */
export const ASI_LEVELS = [4, 8, 12, 16, 19] as const;
export const ASI_POINTS = 2;

/**
 * Routine XP: each training slot, each other slot, and each birthday. Events
 * grant more via `effects.xp`. Sized for 24 slots a year.
 */
export const XP_PER_TRAINING = 2;
export const XP_PER_ACTION = 1;
export const XP_PER_YEAR = 15;

export function levelForXp(xp: number): number {
  let level = 1;
  while (level < MAX_LEVEL && xp >= XP_TABLE[level]!) level++;
  return level;
}

/** XP at which the next level is reached, or null at max level. */
export function xpForNextLevel(xp: number): number | null {
  const level = levelForXp(xp);
  return level >= MAX_LEVEL ? null : XP_TABLE[level]!;
}

/** ASI points earned on the way to `level`. */
export function asiPointsUpTo(level: number): number {
  return ASI_LEVELS.filter((l) => l <= level).length * ASI_POINTS;
}

/** Mutates a draft: adds XP, logs level-ups and grants ASI points. */
export function gainXp(state: GameState, amount: number): void {
  if (amount <= 0) return;
  const ch = state.character;
  const before = levelForXp(ch.xp);
  ch.xp += amount;
  const after = levelForXp(ch.xp);
  for (let level = before + 1; level <= after; level++) {
    const asi = (ASI_LEVELS as readonly number[]).includes(level);
    if (asi) ch.asiPoints += ASI_POINTS;
    pushLog(state, {
      text: `You reached level ${level}!${asi ? ` Ability Score Improvement: +${ASI_POINTS} points to spend.` : ''}`,
      tone: 'good',
    });
  }
}

/** Progress needed for this character's next point in a score. */
export function nextThreshold(ch: Character, stat: StatKey): number {
  return trainingThreshold(ch.stats[stat], naturalLimit(ch, stat));
}

/**
 * Mutates a draft: adds progress to a score, carrying it over into the next
 * point, up to `cap`: the training wall unless the source may go past it (a
 * fight against someone at least as strong, an event). Returns points gained.
 * A score already at or above the cap is left alone, progress included, so
 * drills never wipe out what a fight banked past the wall.
 */
export function addTraining(ch: Character, stat: StatKey, progress: number, cap: number = trainingWall(ch, stat)): number {
  const top = Math.min(STAT_MAX, cap);
  if (ch.stats[stat] >= top || progress <= 0) return 0;
  let gained = 0;
  ch.training[stat] += progress;
  while (ch.stats[stat] < top && ch.training[stat] >= nextThreshold(ch, stat)) {
    ch.training[stat] -= nextThreshold(ch, stat);
    ch.stats[stat] += 1;
    gained++;
  }
  if (ch.stats[stat] >= top) ch.training[stat] = 0;
  return gained;
}

// ── Checks ───────────────────────────────────────────────────────

export interface Roll {
  advantage?: boolean;
  disadvantage?: boolean;
}

/** Whether a character's traits give advantage/disadvantage on a stat (flags `advantage_<stat>`). */
export function traitRoll(ch: Character, stat: StatKey): Roll {
  return { advantage: !!ch.flags[`advantage_${stat}`], disadvantage: !!ch.flags[`disadvantage_${stat}`] };
}

/**
 * Chance that d20 + modifier meets the DC. A natural 20 always succeeds and
 * a natural 1 always fails. Advantage rolls twice and keeps the higher;
 * disadvantage keeps the lower; having both cancels out.
 */
export function rollChance(score: number, dc: number, roll: Roll = {}): number {
  const need = dc - modifier(score); // d20 result needed
  const p = Math.min(0.95, Math.max(0.05, (21 - need) / 20));
  if (roll.advantage && !roll.disadvantage) return 1 - (1 - p) ** 2;
  if (roll.disadvantage && !roll.advantage) return p ** 2;
  return p;
}
