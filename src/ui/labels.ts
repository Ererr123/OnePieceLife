import { RACES_DATA } from '../content/races';
import type { Gender, Race, Region, StatKey } from '../engine/types';

export const STAT_LABELS: Record<StatKey, string> = {
  strength: 'Strength',
  agility: 'Agility',
  endurance: 'Endurance',
  intellect: 'Intellect',
  charisma: 'Charisma',
  willpower: 'Willpower',
};

export const REGION_LABELS: Record<Region, string> = {
  east_blue: 'East Blue',
  west_blue: 'West Blue',
  north_blue: 'North Blue',
  south_blue: 'South Blue',
  paradise: 'Paradise',
  new_world: 'New World',
  sky_island: 'Sky Islands',
  calm_belt: 'Calm Belt',
  red_line: 'Red Line',
  fishman_island: 'Fish-Man Island',
};

export const RACE_LABELS = Object.fromEntries(RACES_DATA.map((r) => [r.id, r.name])) as Record<
  Race,
  string
>;

export const GENDER_LABELS: Record<Gender, string> = {
  male: 'Male',
  female: 'Female',
  nonbinary: 'Non-binary',
};

export const formatBerries = (n: number) => `฿${n.toLocaleString()}`;
