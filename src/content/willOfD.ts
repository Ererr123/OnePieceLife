import type { Race, Stats } from '../engine/types';
import type { Effects } from './schema';

/**
 * The Will of D.: an optional trait bought at character creation.
 * Flags are hooks for future systems (Conqueror's Haki awakening, death scenes,
 * World Government attention).
 */
export const WILL_OF_D: {
  cost: number;
  blurb: string;
  advantages: string[];
  drawbacks: string[];
  effects: Effects;
  /** Raises the training cap (see engine/stats.ts). */
  capBonus: Partial<Stats>;
} = {
  cost: 5,
  blurb:
    'A hidden letter in your name, carried by a bloodline the World Government fears. Those who bear it tend to change the world, and to smile when they die.',
  advantages: [
    '+2 Willpower, trainable up to 22',
    'Advantage on Willpower checks',
    "Conqueror's Haki aptitude",
    'Smiles in the face of death',
    'A "D." in your name',
  ],
  drawbacks: ['The World Government watches the D. bloodline'],
  effects: {
    stats: { willpower: 2 },
    flags: {
      will_of_d: true,
      conquerors_haki_aptitude: true,
      smiles_at_death: true,
      watched_by_world_government: true,
      advantage_willpower: true,
    },
  },
  capBonus: { willpower: 2 },
};

/** Why a character can't carry the Will of D., or null if they can. */
export function willOfDConflict(race: Race): string | null {
  if (race === 'celestial_dragon') {
    return 'The D. are the natural enemies of the gods. No Celestial Dragon carries the Will of D.';
  }
  return null;
}
