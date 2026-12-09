import type { GameDate } from './clock';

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

/** Skills learned by studying, 0–100 each (docs/design/01-time-and-turns.md#subjects-what-study-trains). */
export const SUBJECTS = [
  'navigation',
  'medicine',
  'shipwrighting',
  'cooking',
  'history',
  'engineering',
  'cartography',
  'music',
  'law',
  'sea_lore',
] as const;
export type Subject = (typeof SUBJECTS)[number];
export type Subjects = Record<Subject, number>;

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

/** What a two-week turn can be spent on (definitions in engine/activities.ts). */
export type ActivityId =
  | `train_${StatKey}`
  | `study_${Subject}`
  | 'rest'
  | 'live'
  | 'odd_jobs'
  | 'work'
  | 'street_fights'
  | 'spar';

/**
 * Who you train under (docs/design/15-growth.md#2-teachers). Only a dojo can
 * be chosen for now; masters and legends come with people (Phase 7).
 */
export const TEACHERS = ['self', 'dojo', 'master', 'legend'] as const;
export type Teacher = (typeof TEACHERS)[number];

export interface Character {
  name: string;
  age: number;
  birthYear: number;
  /** 1–12: you age a year at the start of this month. */
  birthMonth: number;
  /** Day of the birth month (1–31); with birthMonth and birthYear, your birthday. */
  birthDay: number;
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
  /** 0–100. Training and work raise it; past 70 training suffers; at 100 you collapse. */
  fatigue: number;
  /** 0–100. Living a little and friends raise it; grinding lowers it. */
  morale: number;
  /** Two-week turns left of forced rest (after collapsing or a bad injury). */
  bedridden: number;
  /** Months in a row each score's regimen was trained (docs/design/15-growth.md#1-training-regimens). */
  momentum: Stats;
  /** Who you train under (a dojo is free). */
  teacher: Teacher;
  /** Street fights won and lost (sparring doesn't count). */
  fights: { won: number; lost: number };
  subjects: Subjects;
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
  /** How you look (engine/appearance.ts): rolled at birth, changeable on the character sheet. */
  appearance: Appearance;
}

/** Looks, as ids from the palettes in engine/appearance.ts. */
export interface Appearance {
  hairColor: string;
  hairStyle: string;
  eyeColor: string;
  /** Skin tone, or fur or scales for races that have them. */
  skin: string;
  /** Grown-up height in centimetres; children are shorter (heightAt). */
  adultHeight: number;
}

export interface LogEntry {
  year: number;
  /** Missing on entries written before monthly turns (save v10). */
  month?: number;
  /** Which two weeks of the month: 0 = weeks 1–2, 1 = weeks 3–4. Missing on summaries of several turns and on entries before save v13. */
  half?: 0 | 1;
  age: number;
  text: string;
  tone?: 'normal' | 'good' | 'bad' | 'story';
}

/** What the last choice did, shown above the event that follows it straight away (the next beat of a scene). */
export interface ChoiceOutcome {
  /** The choice's button text. */
  choice: string;
  /** For a check: how it went. */
  result?: 'success' | 'failure';
  text: string;
  /** Readable effects, like "+5 History, -10 health" (describeEffects). */
  effects: string;
}

export interface PendingEvent {
  eventId: string;
  /** The outcome of the choice that led here, when one did. */
  previous?: ChoiceOutcome;
}

export interface GameState {
  version: number;
  rngState: number;
  date: GameDate;
  /** Which two-week block of the month: 0 = the first, 1 = the second. */
  half: 0 | 1;
  /** Regimens trained so far this month (momentum is counted by the month). */
  monthTrained: StatKey[];
  character: Character;
  worldFlags: Record<string, FlagValue>;
  log: LogEntry[];
  pendingEvent: PendingEvent | null;
  /** Events picked this month that wait for the pending one to be answered. */
  eventQueue: string[];
  /** What you're doing these two weeks; it carries over until you change it. */
  action: ActivityId;
  /** Turns in a row with an event (for the quiet-turns rule). */
  eventStreak: number;
  /** eventId -> date it last fired */
  eventHistory: Record<string, GameDate>;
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
  /** How you look; rolled when left out or not valid for the race and gender. */
  appearance?: Appearance;
  /** 1–12; rolled when left out. */
  birthMonth?: number;
  /** 1 to the month's length; rolled when left out. */
  birthDay?: number;
  /** Points added on top of BASE_STAT per score (bought with escalating point-buy costs). */
  allocation: Stats;
  seed: number;
}
