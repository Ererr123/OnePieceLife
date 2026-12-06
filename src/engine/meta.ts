import type { GameState, MetaState } from './types';

export const INITIAL_META: MetaState = {
  prestige: 0,
  totalPrestigeEarned: 0,
  livesLived: 0,
  achievements: [],
  bestBounty: 0,
  oldestAge: 0,
};

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  check: (s: GameState) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'teenager', name: 'Growing Up', description: 'Reach age 13.', check: (s) => s.character.age >= 13 },
  { id: 'adult', name: 'Ready to Sail', description: 'Reach age 17.', check: (s) => s.character.age >= 17 },
  { id: 'veteran', name: 'Old Salt', description: 'Reach age 60.', check: (s) => s.character.age >= 60 },
  // Bounty achievements count only bounty earned this life (Ohara starts at 79M).
  { id: 'wanted', name: 'Wanted', description: 'Earn your first bounty.', check: (s) => earnedBounty(s) > 0 },
  { id: 'wanted_10m', name: 'Notorious', description: 'Earn 10,000,000 ฿ of bounty.', check: (s) => earnedBounty(s) >= 10_000_000 },
  { id: 'fruit', name: 'Cursed Bite', description: 'Eat a Devil Fruit.', check: (s) => s.character.devilFruit !== null && !s.character.flags.fruit_from_creation },
  { id: 'met_shanks', name: 'Red-Haired Encounter', description: 'Meet Shanks in Foosha Village.', check: (s) => s.character.flags.met_shanks === true },
  { id: 'set_sail', name: 'Set Sail', description: 'Leave home for the sea.', check: (s) => s.character.flags.set_sail === true },
  // World Nobles are born with 500M, so it doesn't count for them.
  {
    id: 'rich',
    name: 'Treasure Hunter',
    description: 'Hold 1,000,000 ฿ (not as a World Noble).',
    check: (s) => s.character.berries >= 1_000_000 && s.character.flags.world_noble !== true,
  },
];

/** Bounty gained during this life, beyond what the character started with. */
export function earnedBounty(state: GameState): number {
  return Math.max(0, state.character.bounty - state.character.startingBounty);
}

export function newAchievements(state: GameState, meta: MetaState): string[] {
  return ACHIEVEMENTS.filter((a) => !meta.achievements.includes(a.id) && a.check(state)).map(
    (a) => a.id,
  );
}

export const MAX_PRESTIGE_AGE = 100;

/** Prestige awarded when a life ends. */
export function computePrestige(state: GameState): number {
  const ch = state.character;
  // Capped so long-lived races (giants) can't farm prestige by aging.
  const ageScore = Math.floor(Math.min(ch.age, MAX_PRESTIGE_AGE) / 5);
  // Only bounty earned during this life counts (Ohara starts at 79M).
  const earned = earnedBounty(state);
  const bountyScore = earned > 0 ? Math.floor(Math.log10(earned)) * 2 : 0;
  // Changing canon is the big payoff of reincarnation.
  const canonChanges = Object.keys(state.worldFlags).filter((k) => k.startsWith('changed_')).length;
  return ageScore + bountyScore + canonChanges * 5;
}

export function endLife(state: GameState, meta: MetaState): MetaState {
  const earned = computePrestige(state);
  return {
    ...meta,
    prestige: meta.prestige + earned,
    totalPrestigeEarned: meta.totalPrestigeEarned + earned,
    livesLived: meta.livesLived + 1,
    bestBounty: Math.max(meta.bestBounty, state.character.bounty),
    oldestAge: Math.max(meta.oldestAge, state.character.age),
  };
}
