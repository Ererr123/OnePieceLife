import type { Effects } from '../content/schema';
import { gainXp, STAT_MAX, STAT_MIN } from './stats';
import type { Character, Faction, GameState, StatKey } from './types';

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
  if (e.health !== undefined) ch.health = clamp(ch.health + e.health, 0, 100);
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
  if (e.devilFruit && ch.devilFruit === null) ch.devilFruit = e.devilFruit;
  if (e.xp) gainXp(state, e.xp);
  if (e.death) kill(ch, e.death);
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
  if (e.xp) parts.push(`${signed(e.xp)} XP`);
  if (e.health) parts.push(`${signed(e.health)} health`);
  if (e.berries) parts.push(`${signed(e.berries)} ฿`);
  if (e.bounty) parts.push(`${signed(e.bounty)} bounty`);
  for (const [k, v] of Object.entries(e.reputation ?? {})) parts.push(`${signed(v)} ${k} rep`);
  if (e.devilFruit) parts.push(`ate the ${e.devilFruit}`);
  return parts.join(', ');
}
