import type { Stats } from '../engine/types';
import type { Effects } from './schema';

export const FRUIT_TYPES = [
  'paramecia',
  'special_paramecia',
  'logia',
  'zoan',
  'ancient_zoan',
  'mythical_zoan',
] as const;
export type FruitType = (typeof FRUIT_TYPES)[number];

export const FRUIT_TYPE_LABELS: Record<FruitType, string> = {
  paramecia: 'Paramecia',
  special_paramecia: 'Special Paramecia',
  logia: 'Logia',
  zoan: 'Zoan',
  ancient_zoan: 'Ancient Zoan',
  mythical_zoan: 'Mythical Zoan',
};

export interface DevilFruitDef {
  id: string;
  name: string;
  /** English name, e.g. "Barrier-Barrier Fruit". */
  english: string;
  type: FruitType;
  /** Creation points to start with this fruit. */
  cost: number;
  /** Who eats it in canon, if anyone. Taking it first changes their story. */
  canonUser?: string;
  blurb: string;
  advantages: string[];
  drawbacks: string[];
  /** Applied when the fruit is eaten, at creation or through an event. Keep in sync with the text. */
  effects: Effects;
  /** Raises the natural training limit for these scores (see engine/stats.ts). */
  capBonus?: Partial<Stats>;
}

/**
 * Black-market price of an uneaten fruit. Even the plainest fruit is worth
 * 100 million; Logia and Mythical Zoans far more.
 */
export const FRUIT_VALUES: Record<FruitType, number> = {
  paramecia: 100_000_000,
  zoan: 100_000_000,
  special_paramecia: 150_000_000,
  ancient_zoan: 150_000_000,
  logia: 300_000_000,
  mythical_zoan: 500_000_000,
};

/** Sale price of a fruit (unknown fruits sell as a plain Paramecia). */
export function fruitValue(id: string): number {
  const f = DEVIL_FRUITS_BY_ID.get(id);
  return f ? FRUIT_VALUES[f.type] : FRUIT_VALUES.paramecia;
}

/** The curse every fruit shares. Applied along with the fruit's own effects. */
export const FRUIT_CURSE: Effects = {
  flags: { cannot_swim: true, seastone_weakness: true },
};
export const FRUIT_CURSE_TEXT = 'The sea rejects you: you can never swim again, and Seastone drains your strength';

/*
 * Flags are hooks for future systems (fruit mastery, Awakening, combat):
 *   conditions: { flags: { logia_intangible: true } }  → attacks without Haki pass through
 *   conditions: { flags: { can_fly: true } }           → travel shortcuts
 */
export const DEVIL_FRUITS: DevilFruitDef[] = [
  {
    id: 'bari_bari',
    name: 'Bari Bari no Mi',
    english: 'Barrier-Barrier Fruit',
    type: 'paramecia',
    cost: 5,
    canonUser: 'Bartolomeo',
    blurb:
      'Create invisible barriers that almost nothing can break: walls, stairs, cages, even armor around your fists. The best defense there is, and with practice, a brutal offense.',
    advantages: ['Near-unbreakable barriers', 'Barrier armor and barrier-crash attacks', '+1 Endurance'],
    drawbacks: ['Your hands must form a cross to make a barrier'],
    effects: { stats: { endurance: 1 }, flags: { barrier_power: true } },
  },
  {
    id: 'un_un',
    name: 'Un Un no Mi',
    english: 'Luck-Luck Fruit',
    type: 'special_paramecia',
    cost: 8,
    blurb:
      'Not in any encyclopedia. Coin flips land your way, stray bullets curve past you, and the right stranger always seems to be in the right bar. Fortune itself bends around you, until it snaps back.',
    advantages: ['Absurd luck: hooks for lucky breaks', 'Advantage on Charisma checks', '+1 Charisma'],
    drawbacks: ['Lean on luck too hard and it bites back'],
    effects: {
      stats: { charisma: 1 },
      flags: { luck_power: true, advantage_charisma: true, luck_backlash: true },
    },
  },
  {
    id: 'pasa_pasa',
    name: 'Pasa Pasa no Mi',
    english: 'Paper-Paper Fruit',
    type: 'logia',
    cost: 9,
    blurb:
      'A Logia from the video games, last seen with a villain named Simon. Become living paper: scatter into a storm of sheets, glide between islands, fold blades sharp enough to cut steel.',
    advantages: ['Logia: attacks pass through you', 'Glide on paper wings between islands', 'Razor paper and origami constructs', '+1 Agility'],
    drawbacks: ['Paper burns: fire users are deadly', 'Water leaves you soggy and slow', 'Haki users can still hit you'],
    effects: {
      stats: { agility: 1 },
      flags: { logia_intangible: true, paper_body: true, can_fly: true, weak_to_fire: true, weak_to_water: true },
    },
  },
  {
    id: 'box_jellyfish',
    name: 'Kurage Kurage no Mi, Model: Box Jellyfish',
    english: 'Jelly-Jelly Fruit, Model: Box Jellyfish',
    type: 'zoan',
    cost: 5,
    blurb:
      'The most venomous creature in the sea, as a fruit that makes you hate the sea. Grow stinging tentacles, turn glass-clear and nearly invisible, and slip your boneless body through any gap.',
    advantages: [
      'Paralyzing venom in your tentacles',
      'Translucent body: nearly invisible when still',
      'Boneless: squeeze through gaps, shrug off blunt hits',
      '+1 Agility, +1 Endurance',
      'Endurance trainable up to 22',
    ],
    drawbacks: ['A sea creature that can never swim again'],
    effects: {
      stats: { agility: 1, endurance: 1 },
      flags: { zoan_transform: true, venom_sting: true, translucent: true, boneless: true },
    },
    capBonus: { endurance: 2 },
  },
  {
    id: 'titanoboa',
    name: 'Hebi Hebi no Mi, Model: Titanoboa',
    english: 'Snake-Snake Fruit, Model: Titanoboa',
    type: 'ancient_zoan',
    cost: 7,
    blurb:
      'The largest snake that ever lived, as long as a fishing boat and as heavy as its anchor. Ancient Zoan durability, and coils that can crush a Sea King.',
    advantages: [
      'Ancient Zoan durability and recovery',
      'Crushing coils and a swallowing bite',
      '+2 Strength, +1 Endurance',
      'Strength trainable up to 24',
    ],
    drawbacks: ['Cold-blooded: sluggish in cold climates', '-1 Agility'],
    effects: {
      stats: { strength: 2, endurance: 1, agility: -1 },
      flags: { zoan_transform: true, ancient_zoan_durability: true, constrictor: true, cold_blooded: true },
    },
    capBonus: { strength: 4 },
  },
  {
    id: 'kyubi',
    name: 'Inu Inu no Mi, Model: Kyubi no Kitsune',
    english: 'Dog-Dog Fruit, Model: Nine-Tailed Fox',
    type: 'mythical_zoan',
    cost: 12,
    canonUser: 'Catarina Devon',
    blurb:
      'A Mythical Zoan rarer than a Logia. Become a nine-tailed fox spirit, and take the exact face and voice of anyone you have seen. Spy, infiltrate, impersonate an Admiral.',
    advantages: [
      'Shapeshift into any person you have seen',
      'Fox-fire and nine tails in full form',
      '+1 Agility, +1 Charisma, +1 Willpower',
    ],
    drawbacks: ['Mythical fruits are coveted by Emperors and the World Government'],
    effects: {
      stats: { agility: 1, charisma: 1, willpower: 1 },
      flags: { zoan_transform: true, mythical_zoan: true, shapeshift_others: true, coveted_fruit: true },
    },
  },
];

export const DEVIL_FRUITS_BY_ID = new Map(DEVIL_FRUITS.map((f) => [f.id, f]));

export function getDevilFruit(id: string): DevilFruitDef {
  const f = DEVIL_FRUITS_BY_ID.get(id);
  if (!f) throw new Error(`Unknown devil fruit "${id}"`);
  return f;
}

/** Display name for a character's fruit (falls back to the raw id for unknown fruits). */
export function fruitName(id: string | null): string {
  if (id === null) return 'None';
  return DEVIL_FRUITS_BY_ID.get(id)?.name ?? id;
}
