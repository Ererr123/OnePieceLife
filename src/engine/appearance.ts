/**
 * How a character looks: hair, eyes, skin (or fur, or scales) and height,
 * rolled at birth from the race and editable on the character sheet. Build
 * isn't stored: it follows your Strength, Endurance and Agility.
 */
import { produce } from 'immer';
import { Rng } from './rng';
import type { Appearance, Character, Gender, GameState, Race } from './types';

export interface Option {
  id: string;
  label: string;
  /** A colour to show it with (hair, eyes, skin), as CSS. */
  swatch?: string;
}

const slug = (label: string) => label.toLowerCase().replace(/[^a-z]+/g, '_').replace(/_$/, '');
const opts = (...labels: string[]): Option[] => labels.map((label) => ({ id: slug(label), label }));
/** Options with colours: [label, css colour] pairs. */
const colors = (...pairs: [string, string][]): Option[] => pairs.map(([label, swatch]) => ({ id: slug(label), label, swatch }));

export const HAIR_COLORS = colors(
  ['Black', '#1b1715'],
  ['Dark brown', '#3b2619'],
  ['Brown', '#6a4127'],
  ['Auburn', '#7f3317'],
  ['Red', '#a3241c'],
  ['Ginger', '#c8642a'],
  ['Blond', '#d8b35e'],
  ['Platinum blond', '#ece0bd'],
  ['White', '#f4f1ea'],
  ['Grey', '#9a968f'],
  ['Green', '#3f7f3c'],
  ['Blue', '#2f5ea8'],
  ['Pink', '#e38bb0'],
  ['Purple', '#6a3f93'],
);
/** Colours the dice favour; the rest (One Piece's greens, blues and pinks) turn up now and then. */
const COMMON_HAIR = new Set(['black', 'dark_brown', 'brown', 'auburn', 'red', 'ginger', 'blond']);

export const HAIR_STYLES = opts(
  'Short and messy',
  'Cropped',
  'Spiky',
  'Buzzed',
  'Shaved',
  'Slicked back',
  'Curly',
  'Wavy, shoulder-length',
  'Long and straight',
  'Ponytail',
  'Braided',
  'Tied in a bun',
  'Dreadlocks',
);

export const EYE_COLORS = colors(
  ['Brown', '#6b4226'],
  ['Dark brown', '#3a2416'],
  ['Hazel', '#8e7040'],
  ['Green', '#3f7a4a'],
  ['Blue', '#3f74b5'],
  ['Grey', '#8a929a'],
  ['Amber', '#c9871f'],
  ['Black', '#151313'],
  ['Red', '#b1221c'],
  ['Violet', '#7a4bb0'],
);
const RARE_EYES = new Set(['red', 'violet']);

const HUMAN_SKIN = colors(
  ['Pale', '#f6e3d3'],
  ['Fair', '#efd2b6'],
  ['Light', '#e3bc96'],
  ['Olive', '#c99d6e'],
  ['Tanned', '#b9824f'],
  ['Brown', '#8d5a35'],
  ['Dark brown', '#64391f'],
  ['Deep brown', '#432414'],
);
const FISHMAN_SKIN = colors(
  ['Blue', '#3d6fb6'],
  ['Pale blue', '#9cc3e4'],
  ['Grey-blue', '#6c8195'],
  ['Green', '#4c8a4f'],
  ['Sea green', '#3f9a8c'],
  ['Red', '#b84336'],
  ['Pink', '#e59aa8'],
  ['Purple', '#7d55a4'],
  ['Grey', '#8c8c8c'],
);
const MINK_FUR = colors(
  ['White', '#f5f2ec'],
  ['Cream', '#eadbb8'],
  ['Golden', '#d4a24a'],
  ['Tawny', '#b97a3c'],
  ['Brown', '#7a4e2d'],
  ['Grey', '#9a9a96'],
  ['Black', '#1d1a18'],
  ['Spotted', 'radial-gradient(circle at 30% 30%, #3a2a1c 18%, transparent 20%), radial-gradient(circle at 70% 65%, #3a2a1c 16%, transparent 18%), #d9b36b'],
  ['Striped', 'repeating-linear-gradient(45deg, #2a1d14 0 3px, #c9873e 3px 7px)'],
);

/** What the skin field means for this race. */
export function skinKind(race: Race): 'skin' | 'scales' | 'fur' {
  return race === 'fishman' ? 'scales' : race === 'mink' ? 'fur' : 'skin';
}

export function skinOptions(race: Race): Option[] {
  const kind = skinKind(race);
  return kind === 'scales' ? FISHMAN_SKIN : kind === 'fur' ? MINK_FUR : HUMAN_SKIN;
}

/** Grown-up heights in cm by race: [min, max] for men; women run about 7% shorter. */
export const HEIGHT_RANGE: Record<Race, [number, number]> = {
  human: [160, 195],
  skypiean: [160, 195],
  three_eye: [155, 190],
  celestial_dragon: [160, 195],
  merfolk: [165, 240],
  fishman: [190, 380],
  mink: [150, 250],
  dwarf: [18, 30],
  giant: [1200, 2200],
  buccaneer: [350, 700],
  oni: [250, 500],
  lunarian: [220, 400],
};

/** The range of grown-up heights this character can pick from on the sheet. */
export function heightRange(race: Race, gender: Gender): [number, number] {
  const [lo, hi] = HEIGHT_RANGE[race];
  const f = gender === 'female' ? 0.93 : gender === 'nonbinary' ? 0.965 : 1;
  return [Math.round(lo * f), Math.round(hi * f)];
}

function pick<T extends Option>(rng: Rng, list: readonly T[], weight: (o: T) => number = () => 1): string {
  return (rng.weighted(list, weight) ?? list[0]!).id;
}

/**
 * Rolls a look for a new character. Uses its own RNG (from the life's seed)
 * so the game's dice, and every seeded test life, stay exactly as they were.
 */
export function rollAppearance(seed: number, race: Race, gender: Gender): Appearance {
  const rng = new Rng((seed ^ 0x5bd1e995) >>> 0);
  const [lo, hi] = heightRange(race, gender);
  // Two dice averaged: most people are near the middle.
  const height = Math.round(lo + ((rng.next() + rng.next()) / 2) * (hi - lo));
  const lunarian = race === 'lunarian';
  const longHair = gender === 'female' ? 3 : 1;
  return {
    hairColor: lunarian ? 'white' : pick(rng, HAIR_COLORS, (o) => (COMMON_HAIR.has(o.id) ? 6 : 1)),
    hairStyle: pick(rng, HAIR_STYLES, (o) =>
      ['wavy_shoulder_length', 'long_and_straight', 'ponytail', 'braided', 'tied_in_a_bun'].includes(o.id) ? longHair : 2,
    ),
    eyeColor: pick(rng, EYE_COLORS, (o) => (RARE_EYES.has(o.id) ? 0.3 : 3)),
    skin: lunarian ? 'deep_brown' : pick(rng, skinOptions(race)),
    adultHeight: height,
  };
}

/** Share of grown-up height at each age: about two-thirds at 6, fully grown at 18. */
export function heightAt(adultHeight: number, age: number): number {
  const points: [number, number][] = [
    [6, 0.66],
    [12, 0.82],
    [16, 0.97],
    [18, 1],
  ];
  let f = 1;
  if (age <= points[0]![0]) f = points[0]![1];
  else {
    for (let i = 1; i < points.length; i++) {
      const [a1, f1] = points[i]!;
      const [a0, f0] = points[i - 1]!;
      if (age <= a1) {
        f = f0 + ((f1 - f0) * (age - a0)) / (a1 - a0);
        break;
      }
    }
  }
  return Math.round(adultHeight * f);
}

/** "24 cm", "1.78 m (5 ft 10 in)", "18 m". */
export function formatHeight(cm: number): string {
  if (cm < 100) return `${cm} cm`;
  if (cm >= 1000) return `${Math.round(cm / 100)} m`;
  const inches = Math.round(cm / 2.54);
  return `${(cm / 100).toFixed(2)} m (${Math.floor(inches / 12)} ft ${inches % 12} in)`;
}

/** Build follows the body you've trained. */
export function buildOf(ch: Pick<Character, 'stats'>): string {
  const power = (ch.stats.strength + ch.stats.endurance) / 2;
  const lean = ch.stats.agility >= power + 3;
  if (power >= 24) return 'a massive, powerful build that looks carved from stone';
  if (power >= 20) return lean ? 'a lean, heavily muscled build' : 'a heavily muscled build';
  if (power >= 16) return lean ? 'a wiry, athletic build' : 'an athletic, muscular build';
  if (power >= 12) return lean ? 'a lean, quick build' : 'an average build';
  return lean ? 'a slight, nimble build' : 'a slight build';
}

/** What your race adds to how you look. */
const RACE_FEATURES: Partial<Record<Race, string>> = {
  merfolk: 'From the waist down you have a long fish tail.',
  dwarf: 'You have a fluffy tail, and the strength of someone many times your size.',
  skypiean: 'Small feathered wings sprout from your back.',
  giant: 'You tower over houses and ships alike.',
  buccaneer: 'You have the huge, heavy frame of the Buccaneers.',
  oni: 'A pair of horns grows from your head.',
  lunarian: 'Black wings spread from your back, and a flame burns behind them.',
  three_eye: 'A third eye sits in the middle of your forehead, usually kept hidden.',
  celestial_dragon: 'You carry yourself with the bearing of a World Noble.',
};

const VARIANT_FEATURES: Record<string, string> = {
  shark: 'You have a shark’s fin, gills and rows of sharp teeth.',
  octopus: 'You have six arms and gills.',
  whale_shark: 'You have a whale shark’s broad, spotted body and gills.',
  manta_ray: 'Wide fins run along your arms, and you have gills.',
  rabbit: 'You have long rabbit ears and powerful legs.',
  dog: 'You have a dog’s ears, snout and keen nose.',
  cat: 'You have a cat’s ears, whiskers and slit pupils.',
  bear: 'You have a bear’s heavy frame and rounded ears.',
};

const label = (list: readonly Option[], id: string) => list.find((o) => o.id === id)?.label ?? id;

const PERSON: Record<Gender, string> = { male: 'man', female: 'woman', nonbinary: 'person' };
const YOUNG: Record<Gender, string> = { male: 'boy', female: 'girl', nonbinary: 'kid' };

/** Words for races that name a person ("an oni woman"); the rest are nouns of their own. */
const RACE_ADJECTIVE: Partial<Record<Race, string>> = {
  human: 'human',
  skypiean: 'Skypiean',
  three_eye: 'three-eyed',
  oni: 'oni',
  lunarian: 'Lunarian',
  giant: 'giant',
  buccaneer: 'Buccaneer',
};

/** "human boy", "shark Fish-Woman", "rabbit Mink", "mermaid", "World Noble". */
export function raceNoun(ch: Pick<Character, 'race' | 'gender' | 'age'>, variantName?: string): string {
  const young = ch.age < 18;
  const who = young ? YOUNG[ch.gender] : PERSON[ch.gender];
  const variant = variantName ? `${variantName.toLowerCase()} ` : '';
  const adjective = RACE_ADJECTIVE[ch.race];
  if (adjective) return `${adjective} ${who}`;
  switch (ch.race) {
    case 'fishman':
      return `${variant}${{ male: 'Fish-Man', female: 'Fish-Woman', nonbinary: 'Fish-Person' }[ch.gender]}`;
    case 'merfolk':
      return { male: 'merman', female: 'mermaid', nonbinary: 'merperson' }[ch.gender];
    case 'mink':
      return `${variant}Mink`;
    case 'dwarf':
      return 'Tontatta';
    case 'celestial_dragon':
      return 'World Noble';
    default:
      return who;
  }
}

/** A short written description, in the second person, as on the character sheet. */
export function describeAppearance(
  ch: Pick<Character, 'age' | 'race' | 'raceVariant' | 'gender' | 'devilFruit' | 'appearance' | 'stats'>,
  variantName?: string,
): string[] {
  const a = ch.appearance;
  const kind = skinKind(ch.race);
  const skin = label(skinOptions(ch.race), a.skin).toLowerCase();
  const covering = kind === 'fur' ? `${skin} fur` : kind === 'scales' ? `${skin} scaled skin` : `${skin} skin`;
  const lines = [
    `You are a ${ch.age}-year-old ${raceNoun(ch, variantName)}, ${formatHeight(heightAt(a.adultHeight, ch.age))} tall, with ${buildOf(ch)}.`,
    `Your hair is ${label(HAIR_COLORS, a.hairColor).toLowerCase()}, ${label(HAIR_STYLES, a.hairStyle).toLowerCase()}. You have ${label(EYE_COLORS, a.eyeColor).toLowerCase()} eyes and ${covering}.`,
  ];
  const feature = (ch.raceVariant && VARIANT_FEATURES[ch.raceVariant]) ?? RACE_FEATURES[ch.race];
  if (feature) lines.push(feature);
  if (ch.devilFruit) lines.push('Like every Devil Fruit user, you sink like a stone in the sea.');
  return lines;
}

/** Whether an appearance is valid for this character (ids from the palettes, a height in range). */
export function isValidAppearance(ch: Pick<Character, 'race' | 'gender'>, a: Appearance): boolean {
  const [lo, hi] = heightRange(ch.race, ch.gender);
  return (
    HAIR_COLORS.some((o) => o.id === a.hairColor) &&
    HAIR_STYLES.some((o) => o.id === a.hairStyle) &&
    EYE_COLORS.some((o) => o.id === a.eyeColor) &&
    skinOptions(ch.race).some((o) => o.id === a.skin) &&
    Number.isInteger(a.adultHeight) &&
    a.adultHeight >= lo &&
    a.adultHeight <= hi
  );
}

/** Change how you look (the character sheet). Invalid changes are ignored. */
export function setAppearance(prev: GameState, part: Partial<Appearance>): GameState {
  const ch = prev.character;
  const next = { ...ch.appearance, ...part };
  if (!isValidAppearance(ch, next)) return prev;
  return produce(prev, (s) => {
    s.character.appearance = next;
  });
}

/**
 * Makes a look fit a race and gender after either changes (on the creation
 * screen): keeps every part that still fits and rolls only the rest.
 */
export function fitAppearance(a: Appearance, race: Race, gender: Gender, seed: number): Appearance {
  if (isValidAppearance({ race, gender }, a)) return a;
  const rolled = rollAppearance(seed, race, gender);
  const [lo, hi] = heightRange(race, gender);
  const inRange = a.adultHeight >= lo && a.adultHeight <= hi;
  return {
    hairColor: HAIR_COLORS.some((o) => o.id === a.hairColor) ? a.hairColor : rolled.hairColor,
    hairStyle: HAIR_STYLES.some((o) => o.id === a.hairStyle) ? a.hairStyle : rolled.hairStyle,
    eyeColor: EYE_COLORS.some((o) => o.id === a.eyeColor) ? a.eyeColor : rolled.eyeColor,
    skin: skinOptions(race).some((o) => o.id === a.skin) ? a.skin : rolled.skin,
    adultHeight: inRange ? a.adultHeight : rolled.adultHeight,
  };
}
