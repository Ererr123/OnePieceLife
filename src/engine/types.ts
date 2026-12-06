export const STAT_KEYS = [
  'strength',
  'agility',
  'endurance',
  'intellect',
  'charisma',
  'willpower',
] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type Stats = Record<StatKey, number>;

/** Broad areas of the world. Birthplaces belong to one; events can gate on it. */
export const REGIONS = [
  'east_blue',
  'west_blue',
  'north_blue',
  'south_blue',
  'paradise',
  'new_world',
  'sky_island',
  'calm_belt',
  'red_line',
  'fishman_island',
] as const;
export type Region = (typeof REGIONS)[number];

export const GENDERS = ['male', 'female', 'nonbinary'] as const;
export type Gender = (typeof GENDERS)[number];

/** Definitions (cost, perks, drawbacks) live in src/content/races.ts. */
export const RACES = [
  'human',
  'fishman',
  'merfolk',
  'mink',
  'dwarf',
  'skypiean',
  'giant',
  'buccaneer',
  'oni',
  'lunarian',
  'three_eye',
  'celestial_dragon',
] as const;
export type Race = (typeof RACES)[number];

export const FACTIONS = ['marines', 'pirates', 'revolutionaries'] as const;
export type Faction = (typeof FACTIONS)[number];

export type FlagValue = boolean | number | string;

export interface Character {
  name: string;
  age: number;
  birthYear: number;
  gender: Gender;
  race: Race;
  /** Sub-type for races that have them (Mink: rabbit, Fish-Man: shark…), else null. */
  raceVariant: string | null;
  birthplace: string;
  region: Region;
  /** Carries the Will of D. (shown as a "D." in the name via displayName). */
  willOfD: boolean;
  /** Who you were before you died (content/pastLives.ts). */
  pastLife: string;
  /** Ability scores, 1–30 (see engine/stats.ts). */
  stats: Stats;
  /** Training progress toward each score's next point. */
  training: Stats;
  /** Experience; the level is derived from it (levelForXp). */
  xp: number;
  /** Unspent Ability Score Improvement points. */
  asiPoints: number;
  health: number; // 0–100
  berries: number;
  bounty: number;
  /** Bounty you were born with (e.g. Ohara). Prestige only counts bounty earned beyond this. */
  startingBounty: number;
  reputation: Record<Faction, number>;
  devilFruit: string | null;
  /** Uneaten fruits you carry: sell them, give them away, or eat one if you have none. */
  heldFruits: string[];
  flags: Record<string, FlagValue>;
  alive: boolean;
  causeOfDeath: string | null;
  /** Age at which old age starts killing you; hidden from the player. */
  lifespan: number;
  /** Uploaded wanted-poster photo as a small JPEG/WebP data URL (engine/portrait.ts), or null. */
  portrait: string | null;
}

export interface LogEntry {
  year: number;
  age: number;
  text: string;
  tone?: 'normal' | 'good' | 'bad' | 'story';
}

export interface PendingEvent {
  eventId: string;
}

export interface GameState {
  version: number;
  rngState: number;
  year: number;
  character: Character;
  worldFlags: Record<string, FlagValue>;
  log: LogEntry[];
  pendingEvent: PendingEvent | null;
  actionsLeft: number;
  /** eventId -> year it last fired */
  eventHistory: Record<string, number>;
}

export interface MetaState {
  prestige: number;
  totalPrestigeEarned: number;
  livesLived: number;
  achievements: string[];
  bestBounty: number;
  oldestAge: number;
}

export interface NewLifeInput {
  name: string;
  gender: Gender;
  birthplace: string;
  /** Ignored when the birthplace forces a race. */
  race: Race;
  /** Variant id for races with variants; defaults to the first one. */
  raceVariant?: string;
  /** Buy the Will of D. (costs WILL_OF_D.cost points). */
  willOfD?: boolean;
  /** Your past life (defaults to office worker). */
  pastLife?: string;
  /** Start with this devil fruit (an id from content/devilFruits.ts), bought with points. */
  devilFruit?: string | null;
  /** Wanted-poster photo (a data URL that passes isValidPortrait). */
  portrait?: string | null;
  /** Points added on top of BASE_STAT per score (bought with escalating point-buy costs). */
  allocation: Stats;
  seed: number;
}
