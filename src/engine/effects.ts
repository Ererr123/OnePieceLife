import type { Effects } from '../content/schema';
import { DEVIL_FRUITS_BY_ID, FRUIT_CURSE, fruitName } from '../content/devilFruits';
import { addTraining, gainXp, STAT_MAX, STAT_MIN } from './stats';
import { SUBJECT_NAMES, type Character, type Faction, type GameState, type StatKey, type Subject } from './types';

export { STAT_MAX, STAT_MIN };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Mutates a draft state (call inside immer `produce`). */
export function applyEffects(state: GameState, e: Effects | undefined): void {
  if (!e) return;
  const ch = state.character;

  if (e.stats) {
    for (const [key, delta] of Object.entries(e.stats)) {
      const k = key as StatKey;
      ch.stats[k] = clamp(ch.stats[k] + delta, STAT_MIN, STAT_MAX);
    }
  }
  if (e.progress) {
    for (const [key, amount] of Object.entries(e.progress)) addTraining(ch, key as StatKey, amount, STAT_MAX);
  }
  if (e.health !== undefined) ch.health = clamp(ch.health + e.health, 0, 100);
  if (e.morale !== undefined) ch.morale = clamp(ch.morale + e.morale, 0, 100);
  if (e.subjects) {
    for (const [key, delta] of Object.entries(e.subjects)) {
      const k = key as Subject;
      ch.subjects[k] = clamp(ch.subjects[k] + delta, 0, 100);
    }
  }
  if (e.berries !== undefined) ch.berries = Math.max(0, ch.berries + e.berries);
  if (e.bounty !== undefined) ch.bounty = Math.max(0, ch.bounty + e.bounty);
  if (e.reputation) {
    for (const [key, delta] of Object.entries(e.reputation)) {
      const f = key as Faction;
      ch.reputation[f] = clamp(ch.reputation[f] + delta, -100, 100);
    }
  }
  if (e.flags) Object.assign(ch.flags, e.flags);
  if (e.worldFlags) Object.assign(state.worldFlags, e.worldFlags);
  // A second fruit can't be eaten safely, so it's carried instead.
  if (e.devilFruit) {
    if (ch.devilFruit === null) eatFruit(state, e.devilFruit);
    else ch.heldFruits.push(e.devilFruit);
  }
  if (e.holdFruit) ch.heldFruits.push(e.holdFruit);
  if (e.giveAwayFruit) ch.heldFruits.shift();
  if (e.xp) gainXp(state, e.xp);
  if (e.death) kill(ch, e.death);
}

/** Mutates a draft: eats a fruit (the character must have none), applying its powers and the curse. */
export function eatFruit(state: GameState, id: string): void {
  const ch = state.character;
  if (ch.devilFruit !== null) throw new Error('Already has a devil fruit');
  ch.devilFruit = id;
  const fruit = DEVIL_FRUITS_BY_ID.get(id);
  if (fruit) {
    applyEffects(state, fruit.effects);
    applyEffects(state, FRUIT_CURSE);
  }
}

export function kill(ch: Character, cause: string): void {
  if (!ch.alive) return;
  ch.alive = false;
  ch.health = 0;
  ch.causeOfDeath = cause;
}

/** Short human-readable summary of an effect block, for the log. */
export function describeEffects(e: Effects | undefined): string {
  if (!e) return '';
  const parts: string[] = [];
  const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  for (const [k, v] of Object.entries(e.stats ?? {})) parts.push(`${signed(v)} ${k}`);
  for (const [k, v] of Object.entries(e.progress ?? {})) parts.push(`${signed(v)} ${k} progress`);
  if (e.xp) parts.push(`${signed(e.xp)} XP`);
  if (e.health) parts.push(`${signed(e.health)} health`);
  if (e.morale) parts.push(`${signed(e.morale)} morale`);
  for (const [k, v] of Object.entries(e.subjects ?? {})) parts.push(`${signed(v)} ${SUBJECT_NAMES[k as Subject]}`);
  if (e.berries) parts.push(`${signed(e.berries)} ฿`);
  if (e.bounty) parts.push(`${signed(e.bounty)} bounty`);
  for (const [k, v] of Object.entries(e.reputation ?? {})) parts.push(`${signed(v)} ${k} rep`);
  if (e.devilFruit) parts.push(`got the ${fruitName(e.devilFruit)}`);
  if (e.holdFruit) parts.push(`got the ${fruitName(e.holdFruit)}`);
  if (e.giveAwayFruit) parts.push('gave away a fruit');
  return parts.join(', ');
}
