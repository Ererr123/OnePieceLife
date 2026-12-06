import type { Race, Stats } from '../engine/types';
import type { Effects } from './schema';

/** A sub-type of a race (Mink: rabbit, dog…; Fish-Man: shark, octopus…). */
export interface RaceVariant {
  id: string;
  name: string;
  blurb: string;
  advantages: string[];
  drawbacks?: string[];
  /** Applied after the race's own effects. */
  effects: Effects;
  /** Raises the training cap above 20 for these scores. */
  capBonus?: Partial<Stats>;
}

export interface RaceDef {
  id: Race;
  name: string;
  /**
   * Creation points. Omitted for races whose homeland only allows its native
   * races (Elbaf, Zou…): their cost is part of the birthplace. A birthplace
   * with nativeRaces always waives race cost.
   */
  cost?: number;
  /** false = only obtainable when a birthplace forces it. */
  selectable: boolean;
  blurb: string;
  advantages: string[];
  drawbacks: string[];
  /** Applied once at birth, before birthplace effects. Keep in sync with the text above. */
  effects: Effects;
  /** Raises the training cap above 20 (the human peak) for these scores. */
  capBonus?: Partial<Stats>;
  /** If set, this race can ONLY be born in these birthplaces. */
  homelands?: string[];
  /** If set, the player picks one; the first is the default. */
  variants?: RaceVariant[];
}

/*
 * Flags here are hooks for future events and systems, e.g.
 *   conditions: { race: [merfolk], gender: [female], age: { min: 30 } }  → a mermaid’s tail splits into legs (a merman’s never does)
 *   conditions: { flags: { hunted_by_world_government: true } }
 *   conditions: { flags: { sulong_form: true } }           → full-moon events
 */
export const RACES_DATA: RaceDef[] = [
  {
    id: 'human',
    name: 'Human',
    cost: 0,
    selectable: true,
    blurb: 'The most common race in the world. No special gifts, and no one hunts you just for existing.',
    advantages: ['Free', 'Blends in anywhere', 'No racial drawbacks'],
    drawbacks: [],
    effects: {},
  },
  {
    id: 'skypiean',
    name: 'Skypiean',
    selectable: true,
    homelands: ['skypiea'],
    blurb: 'Sky people with small wings on their backs, born in the thin air of the sky islands.',
    advantages: ['+1 Agility, +1 Endurance', 'High-altitude lungs'],
    drawbacks: ["Wings can't fly", 'Stands out on the Blue Sea'],
    effects: { stats: { agility: 1, endurance: 1 }, flags: { vestigial_wings: true } },
  },
  {
    id: 'merfolk',
    name: 'Merfolk',
    selectable: true,
    homelands: ['fishman_island'],
    blurb: 'The fastest swimmers in the world. A mermaid’s tail splits into legs at 30; a merman’s never does.',
    capBonus: { agility: 2 },
    advantages: ['+3 Agility, +1 Charisma', 'Agility trainable up to 22', 'Breathes underwater', 'Fastest swimmer in the sea', 'Can talk to fish'],
    drawbacks: ['No legs on land: mermaids get them at 30, mermen never', 'Prime target for slave traders', '-1 Strength'],
    effects: {
      stats: { agility: 3, charisma: 1, strength: -1 },
      flags: {
        breathes_underwater: true,
        talks_to_fish: true,
        merfolk_tail: true,
        slave_trade_target: true,
      },
    },
  },
  {
    id: 'dwarf',
    name: 'Dwarf (Tontatta)',
    // Has its own cost despite the homeland: Dressrosa also allows humans and
    // grants +3 points as a hard start, so a free Dwarf would be a bargain.
    cost: 2,
    selectable: true,
    homelands: ['dressrosa'],
    blurb:
      'Tiny people from the Tontatta Kingdom on Green Bit, next to Dressrosa. Enormously strong for their size, blindingly fast, and famously easy to fool.',
    capBonus: { agility: 2, strength: 2 },
    advantages: ['+3 Agility, +2 Strength', 'Agility and Strength trainable up to 22', 'Tiny: easy to hide'],
    drawbacks: ['Gullible: -2 Intellect', 'Fragile: -2 Endurance'],
    effects: {
      stats: { agility: 3, strength: 2, intellect: -2, endurance: -2 },
      flags: { tiny: true, gullible: true },
    },
  },
  {
    id: 'fishman',
    name: 'Fish-Man',
    selectable: true,
    homelands: ['fishman_island'],
    blurb: 'Born ten times stronger than a human, and twice that underwater. Treated as monsters on the surface.',
    capBonus: { strength: 2 },
    advantages: ['+3 Strength, +2 Endurance', 'Strength trainable up to 22', 'Breathes underwater', 'Huge strength in water'],
    drawbacks: ['Human prejudice: -10 marine rep', 'Humans refuse to share blood'],
    effects: {
      stats: { strength: 3, endurance: 2 },
      reputation: { marines: -10 },
      flags: { breathes_underwater: true, faces_human_prejudice: true },
    },
    variants: [
      {
        id: 'shark',
        name: 'Shark',
        blurb: 'Rows of teeth and a predator’s instincts, like Arlong.',
        advantages: ['+1 Strength', 'Shark teeth: a deadly bite'],
        effects: { stats: { strength: 1 }, flags: { shark_teeth: true } },
      },
      {
        id: 'octopus',
        name: 'Octopus',
        blurb: 'Six arms and ink to spray, like Hatchan.',
        advantages: ['+1 Strength, +1 Agility', 'Six arms: wield six swords', 'Ink spray'],
        effects: { stats: { strength: 1, agility: 1 }, flags: { six_arms: true, ink_spray: true } },
      },
      {
        id: 'whale_shark',
        name: 'Whale Shark',
        blurb: 'Huge, calm and nearly unbreakable, like Jinbe.',
        advantages: ['+2 Endurance', 'Can command whale sharks'],
        effects: { stats: { endurance: 2 }, flags: { commands_whale_sharks: true } },
      },
      {
        id: 'manta_ray',
        name: 'Manta Ray',
        blurb: 'Fast and graceful in the water, like Kuroobi.',
        advantages: ['+2 Agility', 'Gliding swimmer'],
        effects: { stats: { agility: 2 }, flags: { manta_glide: true } },
      },
    ],
  },
  {
    id: 'mink',
    name: 'Mink',
    selectable: true,
    homelands: ['zou'],
    blurb: 'Animal people who are born warriors, with Electro running through their bodies.',
    capBonus: { agility: 2 },
    advantages: ['+3 Agility, +2 Strength', 'Agility trainable up to 22', 'Electro from birth', 'Sulong form under a full moon'],
    drawbacks: ['Sulong is uncontrolled without training', 'Instantly recognizable'],
    effects: {
      stats: { agility: 3, strength: 2 },
      flags: { electro: true, sulong_form: true, sulong_uncontrolled: true },
    },
    variants: [
      {
        id: 'rabbit',
        name: 'Rabbit',
        blurb: 'The fastest of the minks, like Carrot.',
        advantages: ['+1 Agility', 'Huge leaps'],
        drawbacks: ['-1 Endurance'],
        effects: { stats: { agility: 1, endurance: -1 }, flags: { mink_leap: true } },
      },
      {
        id: 'dog',
        name: 'Dog',
        blurb: 'Loyal, tough trackers, like Inuarashi and Wanda.',
        advantages: ['+1 Endurance, +1 Willpower', 'Keen nose: track anything'],
        effects: { stats: { endurance: 1, willpower: 1 }, flags: { keen_nose: true } },
      },
      {
        id: 'cat',
        name: 'Cat',
        blurb: 'Agile night hunters, like Nekomamushi.',
        advantages: ['+1 Agility, +1 Strength', 'Night vision'],
        effects: { stats: { agility: 1, strength: 1 }, flags: { night_vision: true } },
      },
      {
        id: 'bear',
        name: 'Bear',
        blurb: 'Big and powerful, like Bepo.',
        advantages: ['+1 Strength, +1 Endurance', 'Thick fur: handles the cold'],
        drawbacks: ['-1 Agility'],
        effects: { stats: { strength: 1, endurance: 1, agility: -1 }, flags: { thick_fur: true } },
      },
    ],
  },
  {
    id: 'three_eye',
    name: 'Three-Eye Tribe',
    cost: 6,
    selectable: true,
    blurb: 'A near-extinct tribe with a third eye. Awakened, it can read Poneglyphs.',
    capBonus: { intellect: 2 },
    advantages: ['+2 Intellect, +2 Willpower', 'Intellect trainable up to 22', 'Third eye can awaken to read Poneglyphs'],
    drawbacks: ['Shunned as a monster: -2 Charisma', 'Hunted by collectors'],
    effects: {
      stats: { intellect: 2, willpower: 2, charisma: -2 },
      flags: { third_eye: true, collector_target: true },
    },
  },
  {
    id: 'giant',
    name: 'Giant',
    selectable: true,
    homelands: ['elbaf'],
    blurb: 'Towering warriors from Elbaf, bound by a code of honor and battle.',
    capBonus: { strength: 4, endurance: 2 },
    advantages: ['+3 Strength, +2 Endurance', 'Strength trainable up to 24, Endurance up to 22', 'Enormous size'],
    drawbacks: ['-2 Agility', "Doesn't fit on most ships or in most towns"],
    effects: { stats: { strength: 3, endurance: 2, agility: -2 }, flags: { giant_size: true } },
  },
  {
    id: 'buccaneer',
    name: 'Buccaneer',
    cost: 8,
    selectable: true,
    blurb: 'A huge, immensely durable people the World Government enslaved and nearly wiped out.',
    capBonus: { strength: 2, endurance: 4 },
    advantages: ['+3 Strength, +2 Endurance', 'Endurance trainable up to 24, Strength up to 22', 'Huge and incredibly durable'],
    drawbacks: ['Hunted by the World Government', 'Enslavement target: -20 marine rep'],
    effects: {
      stats: { strength: 3, endurance: 2 },
      reputation: { marines: -20 },
      flags: { buccaneer_blood: true, hunted_by_world_government: true, slave_trade_target: true },
    },
  },
  {
    id: 'oni',
    name: 'Oni',
    cost: 9,
    selectable: true,
    blurb: 'Horned demons out of legend. Monstrously strong and tough, and feared wherever they go.',
    capBonus: { strength: 4, endurance: 2 },
    advantages: ['+3 Strength, +2 Endurance, +1 Willpower', 'Strength trainable up to 24, Endurance up to 22', 'Horns: terrifying presence'],
    drawbacks: ['Feared as a demon: -1 Charisma'],
    effects: {
      stats: { strength: 3, endurance: 2, willpower: 1, charisma: -1 },
      flags: { oni_horns: true },
    },
  },
  {
    id: 'lunarian',
    name: 'Lunarian',
    cost: 12,
    selectable: true,
    capBonus: { endurance: 4, strength: 2 },
    blurb:
      'A race thought to be extinct: white hair, dark skin, black wings, and a flame on the back. While the flame burns, they are almost invulnerable.',
    advantages: [
      '+3 Endurance, +2 Strength, +2 Willpower',
      'Endurance trainable up to 24, Strength up to 22',
      'Back flame: near-invulnerable while lit',
      'Survives any environment',
      'Can cover the wings and flame to pass unnoticed',
    ],
    drawbacks: [
      'Hunted by the World Government and Marines: -30 marine rep',
      'Vulnerable when the flame goes out',
    ],
    effects: {
      stats: { endurance: 3, strength: 2, willpower: 2 },
      reputation: { marines: -30 },
      flags: {
        lunarian_flame: true,
        survives_any_environment: true,
        hunted_by_world_government: true,
        can_conceal_race: true,
      },
    },
  },
  {
    id: 'celestial_dragon',
    name: 'Celestial Dragon',
    selectable: false,
    homelands: ['mary_geoise'],
    blurb: 'Descendants of the twenty founding kings. Only obtainable by being born in Mary Geoise.',
    advantages: ['See Mary Geoise'],
    drawbacks: [],
    effects: {},
  },
];

export const RACES_BY_ID = new Map(RACES_DATA.map((r) => [r.id, r]));

export function getRace(id: string): RaceDef {
  const r = RACES_BY_ID.get(id as Race);
  if (!r) throw new Error(`Unknown race "${id}"`);
  return r;
}

/** The chosen variant, or the race's default (first) one; null for races without variants. */
export function getVariant(race: Race, variantId?: string | null): RaceVariant | null {
  const variants = getRace(race).variants;
  if (!variants) return null;
  if (!variantId) return variants[0]!;
  const v = variants.find((x) => x.id === variantId);
  if (!v) throw new Error(`Unknown ${getRace(race).name} type "${variantId}"`);
  return v;
}
