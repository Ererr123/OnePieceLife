import { DEVIL_FRUITS_BY_ID } from '../content/devilFruits';
import { monthIndex, parseDate } from './clock';
import type { Conditions } from '../content/schema';
import type { FlagValue, GameState } from './types';

function inRange(value: number, r: { min?: number; max?: number } | undefined): boolean {
  if (!r) return true;
  if (r.min !== undefined && value < r.min) return false;
  if (r.max !== undefined && value > r.max) return false;
  return true;
}

export function checkConditions(state: GameState, c: Conditions | undefined): boolean {
  if (!c) return true;
  const ch = state.character;

  if (!inRange(ch.age, c.age)) return false;
  if (!inRange(state.date.year, c.year)) return false;
  if (c.date) {
    const now = monthIndex(state.date);
    if (c.date.min !== undefined && now < monthIndex(parseDate(c.date.min))) return false;
    if (c.date.max !== undefined && now > monthIndex(parseDate(c.date.max))) return false;
  }
  if (c.month && !c.month.includes(state.date.month)) return false;
  if (c.region && !c.region.includes(ch.region)) return false;
  if (c.birthplace && !c.birthplace.includes(ch.birthplace)) return false;
  if (c.race && !c.race.includes(ch.race)) return false;
  if (c.gender && c.gender !== ch.gender) return false;
  if (c.willOfD !== undefined && c.willOfD !== ch.willOfD) return false;
  if (!inRange(ch.bounty, c.bounty)) return false;
  if (!inRange(ch.berries, c.berries)) return false;
  if (c.hasDevilFruit !== undefined && (ch.devilFruit !== null) !== c.hasDevilFruit) return false;
  if (c.pastLife && !c.pastLife.includes(ch.pastLife)) return false;
  if (c.holdsFruit !== undefined && ch.heldFruits.length > 0 !== c.holdsFruit) return false;
  if (c.devilFruit && (ch.devilFruit === null || !c.devilFruit.includes(ch.devilFruit))) return false;
  if (c.fruitType) {
    const type = ch.devilFruit === null ? undefined : DEVIL_FRUITS_BY_ID.get(ch.devilFruit)?.type;
    if (!type || !c.fruitType.includes(type)) return false;
  }

  if (c.stats) {
    for (const [key, r] of Object.entries(c.stats)) {
      if (!inRange(ch.stats[key as keyof typeof ch.stats], r)) return false;
    }
  }
  if (!flagsMatch(ch.flags, c.flags, c.notFlags)) return false;
  if (!flagsMatch(state.worldFlags, c.worldFlags, c.notWorldFlags)) return false;

  return true;
}

/**
 * Flag semantics, used for both character and world flags:
 *  - an unset flag counts as `false`, so `flags: { x: false }` matches when x was never set;
 *  - otherwise `flags` compares exactly (`x: 2` matches only 2);
 *  - `notFlags: [x]` passes when x is falsy: unset, false, 0 or ''.
 */
function flagsMatch(
  have: Record<string, FlagValue>,
  want: Record<string, FlagValue> | undefined,
  notSet: string[] | undefined,
): boolean {
  if (want) {
    for (const [key, v] of Object.entries(want)) {
      if ((have[key] ?? false) !== v) return false;
    }
  }
  return !notSet?.some((f) => Boolean(have[f]));
}
