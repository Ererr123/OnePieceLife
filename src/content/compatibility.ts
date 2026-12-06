import type { Race } from '../engine/types';
import { BIRTHPLACES, getBirthplace } from './birthplaces';
import { getRace, RACES_DATA } from './races';

/**
 * Why this race can't be born in this birthplace, or null if it can.
 * Single source of truth for the engine (rejects) and the UI (explains).
 *
 * Two kinds of rule:
 *  - birthplace.nativeRaces: only these races are born here (Mary Geoise, Elbaf…)
 *  - race.homelands: this race is only born in these places (Giant → Elbaf…)
 */
export function raceConflict(birthplaceId: string, race: Race): string | null {
  const b = getBirthplace(birthplaceId);
  const r = getRace(race);
  if (b.nativeRaces && !b.nativeRaces.includes(race)) {
    return b.raceRule ?? `${r.name} can't be born in ${b.name}.`;
  }
  if (r.homelands && !r.homelands.includes(birthplaceId)) {
    const names = r.homelands.map((id) => getBirthplace(id).name).join(' or ');
    return `${r.name} can only be born in ${names}.`;
  }
  return null;
}

export function isCompatible(birthplaceId: string, race: Race): boolean {
  return raceConflict(birthplaceId, race) === null;
}

/**
 * The race a character actually gets. If the birthplace restricts races and
 * the pick isn't allowed, fall back to its first native race (a forced race).
 */
export function resolveRace(birthplaceId: string, chosen: Race): Race {
  const native = getBirthplace(birthplaceId).nativeRaces;
  if (native && !native.includes(chosen)) return native[0]!;
  return chosen;
}

/** A race that works for this birthplace, keeping the current pick if possible. */
export function fallbackRace(birthplaceId: string, chosen: Race): Race {
  const resolved = resolveRace(birthplaceId, chosen);
  if (isCompatible(birthplaceId, resolved)) return resolved;
  return 'human';
}

export function compatibleRaces(birthplaceId: string): Race[] {
  return RACES_DATA.filter((r) => isCompatible(birthplaceId, r.id)).map((r) => r.id);
}

export function compatibleBirthplaces(race: Race): string[] {
  return BIRTHPLACES.filter((b) => isCompatible(b.id, race)).map((b) => b.id);
}
