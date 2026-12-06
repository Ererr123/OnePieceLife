import type { Effects } from './schema';
import type { Gender, Race, Region } from '../engine/types';
import {
  ACE_BIRTH_YEAR,
  ageIn,
  ALABASTA_DROUGHT_YEAR,
  CANON_START_YEAR,
  DEFAULT_BIRTH_YEAR,
  DEFAULT_START_AGE,
  DRESSROSA_COUP_YEAR,
  ENEL_SKYPIEA_YEAR,
  FISHER_TIGER_RAID_YEAR,
  FLEVANCE_FALL_YEAR,
  ODEN_EXECUTION_YEAR,
  OHARA_BUSTER_CALL_YEAR,
  ROBIN_FIRST_BOUNTY,
  ROGER_EXECUTION_YEAR,
} from '../engine/timeline';

/** Like every route, the Ohara MC starts at 6, during the Buster Call: born 1496, 26 at canon start. */
const OHARA_BIRTH_YEAR = OHARA_BUSTER_CALL_YEAR - DEFAULT_START_AGE; // 1496
const OHARA_AGE_AT_CANON = CANON_START_YEAR - OHARA_BIRTH_YEAR; // 26
/** Extra years of play before canon compared with every other route. */
export const OHARA_EXTRA_YEARS =
  DEFAULT_BIRTH_YEAR + DEFAULT_START_AGE - OHARA_BUSTER_CALL_YEAR; // 1506 - 1502 = 4

export interface BirthplaceDef {
  id: string;
  name: string;
  region: Region;
  /**
   * Creation points this birthplace costs. Negative = it GRANTS points
   * (hard-mode starts like Dressrosa and Flevance).
   */
  cost: number;
  blurb: string;
  /** Short perk lines shown on the creation screen. Keep in sync with `effects`. */
  perks: string[];
  /** Applied once at birth: stat bonuses, starting berries, reputation, flags. */
  effects: Effects;
  /**
   * If set, ONLY these races can be born here, and their race cost is
   * included in the birthplace cost. One entry = that race is forced.
   */
  nativeRaces?: Race[];
  /** Why other races can't be born here (shown in the UI). */
  raceRule?: string;
  forcedGender?: Gender;
  /** Override the default birth year (1500). Every route starts at age 6. */
  birthYear?: number;
  /** Override the opening log line. */
  intro?: (name: string) => string;
}

/*
 * Flags set here are hooks for future events, e.g.
 *   conditions: { birthplace: [dressrosa], year: { min: 1514, max: 1514 } }   (the coup)
 *
 * Any year mentioned in a blurb or perk must come from engine/timeline.ts.
 *   conditions: { flags: { amber_lead_syndrome: true } }
 */
export const BIRTHPLACES: BirthplaceDef[] = [
  // ── The Blues ──────────────────────────────────────────────
  {
    id: 'loguetown',
    name: 'Loguetown',
    region: 'east_blue',
    cost: 0,
    blurb: `The Town of the Beginning and the End. Roger is executed here in ${ROGER_EXECUTION_YEAR}, the year you are born, and his last words start the Great Pirate Era. The last stop before the Grand Line.`,
    perks: ['+1 Charisma, +1 Willpower, +200 ฿', 'Pirate traffic: +5 pirate rep', 'Close to canon events in East Blue'],
    effects: {
      stats: { charisma: 1, willpower: 1 },
      reputation: { pirates: 5 },
      berries: 200,
      flags: { grand_line_gateway: true },
    },
  },
  {
    id: 'baterilla',
    name: 'Baterilla',
    region: 'south_blue',
    cost: 0,
    blurb: `A quiet South Blue island. After Roger's execution in ${ROGER_EXECUTION_YEAR}, the year you're born, the Marines comb it for his child, and you grow up in the middle of that hunt. Portgas D. Rouge hides here, and in ${ACE_BIRTH_YEAR} she gives birth to Ace, who is taken far away.`,
    perks: [
      '+1 Endurance, +1 Willpower',
      `Survived the Marine hunt for Roger's child: -5 marine rep`,
      `Ace is born here in ${ACE_BIRTH_YEAR}, when you are ${ageIn(ACE_BIRTH_YEAR)}`,
    ],
    effects: {
      stats: { endurance: 1, willpower: 1 },
      reputation: { marines: -5 },
    },
  },
  {
    id: 'flevance',
    name: 'Flevance',
    region: 'north_blue',
    cost: -4,
    blurb: `The White City, rich from amber lead. You know what that lead does, and you know it ends in fire in ${FLEVANCE_FALL_YEAR}.`,
    perks: [
      'HARD START: grants +4 points',
      '+3 Intellect (medical city), +2,000 ฿',
      'Born with Amber Lead Syndrome: -20 health',
      `The city falls in ${FLEVANCE_FALL_YEAR}, when you are ${ageIn(FLEVANCE_FALL_YEAR)}`,
    ],
    effects: {
      stats: { intellect: 3 },
      berries: 2000,
      health: -20,
      flags: { amber_lead_syndrome: true },
    },
  },

  {
    // NOTE: Ohara is the one route born EARLIER than all others. Every
    // other route is born in 1500 (22 at canon start, 1522) and starts in
    // 1506. The Ohara MC is born in 1496: 6 years old at the 1502 Buster
    // Call and 26 at canon start, still younger than Robin (born 1494).
    // That's 4 extra years of play before canon (OHARA_EXTRA_YEARS). The life starts DURING
    // the Buster Call, as they escape. The tragedy can't be prevented on
    // this route.
    id: 'ohara',
    name: 'Ohara',
    region: 'west_blue',
    cost: 15,
    birthYear: OHARA_BIRTH_YEAR,
    blurb:
      'The island of scholars and the Tree of Knowledge. You wake up as it burns. The Buster Call has already begun, and all you can do is run.',
    perks: [
      `HARD START: begins mid-Buster Call (${OHARA_BUSTER_CALL_YEAR})`,
      `Born ${OHARA_BIRTH_YEAR}: earlier than every other route. Age ${OHARA_AGE_AT_CANON} at the start of canon`,
      `+${OHARA_EXTRA_YEARS} extra years before canon compared with other routes`,
      'Can read Poneglyphs',
      'Nico Robin is your ally',
      `Instant ${ROBIN_FIRST_BOUNTY.toLocaleString('en-US')} ฿ bounty, the same as Robin's`,
      '+3 Intellect, +1 Willpower',
      'Hunted by the World Government: -40 marine rep',
      'Sympathy from the Revolutionaries: +5 revolutionary rep',
    ],
    effects: {
      stats: { intellect: 3, willpower: 1 },
      bounty: ROBIN_FIRST_BOUNTY,
      reputation: { marines: -40, revolutionaries: 5 },
      flags: {
        poneglyph_reading: true,
        robin_ally: true,
        ohara_survivor: true,
        hunted_by_world_government: true,
      },
    },
    intro: (name) =>
      `Year ${OHARA_BUSTER_CALL_YEAR}, Ohara. ${name} is six years old when the memories of another life crash back in, along with the sound of cannon fire. The Tree of Knowledge is burning. You already know how this ends: no one can stop the Buster Call. A girl with dark hair grabs your hand, and the two of you run for the shore. You are the last scholars of Ohara, and the World Government wants you dead.`,
  },

  // ── Paradise (first half of the Grand Line) ───────────────────
  {
    id: 'alabasta',
    name: 'Alabasta',
    region: 'paradise',
    cost: 2,
    blurb: `A desert kingdom ruled by the Nefertari family. Peaceful for now, but in ${ALABASTA_DROUGHT_YEAR} Crocodile's Baroque Works begins stealing its rain.`,
    perks: [
      '+2 Endurance, +1 Intellect, +300 ฿',
      'Desert survival',
      `The drought begins in ${ALABASTA_DROUGHT_YEAR}, when you are ${ageIn(ALABASTA_DROUGHT_YEAR)}`,
    ],
    effects: {
      stats: { endurance: 2, intellect: 1 },
      berries: 300,
      flags: { desert_survival: true },
    },
  },
  {
    id: 'water_7',
    name: 'Water 7',
    region: 'paradise',
    cost: 3,
    blurb: 'City of Water and the best shipwrights in the world. The Sea Train links it to Enies Lobby.',
    perks: ['+2 Intellect, +1 Strength', 'Shipwright training', '+1,000 ฿'],
    effects: {
      stats: { intellect: 2, strength: 1 },
      berries: 1000,
      flags: { shipwright_training: true },
    },
  },

  // ── Sky Islands ─────────────────────────────────────────────
  {
    id: 'skypiea',
    name: 'Skypiea',
    region: 'sky_island',
    cost: 6,
    blurb: 'A sky island 10,000 meters above the sea. Dials, Mantra, and a Blue Sea you have never seen.',
    perks: [
      'Forced race: Skypiean (included in cost)',
      '+2 Willpower',
      'Mantra aptitude (Observation Haki)',
      'Starts with a Dial',
      `Enel conquers Skypiea in ${ENEL_SKYPIEA_YEAR}, when you are ${ageIn(ENEL_SKYPIEA_YEAR)}`,
    ],
    nativeRaces: ['skypiean'],
    raceRule: 'Only Skypieans are born on the sky islands.',
    effects: {
      stats: { willpower: 2 },
      flags: { mantra_aptitude: true, has_dial: true },
    },
  },

  // ── Calm Belt ───────────────────────────────────────────────
  {
    id: 'amazon_lily',
    name: 'Amazon Lily',
    region: 'calm_belt',
    cost: 6,
    blurb: 'Island of Women, home of the Kuja. Every warrior learns Haki, and no man may set foot here.',
    perks: [
      'Forced gender: Female · Forced race: Human (Kuja)',
      '+2 Strength, +3 Willpower',
      'Kuja Haki training',
      'Surrounded by the Calm Belt: hard to leave',
    ],
    forcedGender: 'female',
    nativeRaces: ['human'],
    raceRule: 'Only Kuja, who are human women, are born on Amazon Lily.',
    effects: {
      stats: { strength: 2, willpower: 3 },
      flags: { kuja_warrior: true, haki_aptitude: true },
    },
  },

  // ── Fish-Man Island ─────────────────────────────────────────
  {
    id: 'fishman_island',
    name: 'Fish-Man Island',
    region: 'fishman_island',
    cost: 6,
    blurb: '10,000 meters below the sea, under the Red Line. Beautiful, and bitter about the surface world.',
    perks: [
      'Race: Fish-Man or Merfolk (included in cost)',
      'Fish-Man Karate access',
      '+1 Willpower',
    ],
    nativeRaces: ['fishman', 'merfolk'],
    raceRule: 'Only Fish-Men and Merfolk are born on Fish-Man Island.',
    effects: {
      stats: { willpower: 1 },
      flags: { fishman_karate_access: true },
    },
  },

  // ── Red Line ────────────────────────────────────────────────
  {
    id: 'mary_geoise',
    name: 'Mary Geoise',
    region: 'red_line',
    cost: 12,
    blurb: `The Holy Land on top of the Red Line. You are born a World Noble, untouchable and hated by everyone below. In ${FISHER_TIGER_RAID_YEAR}, when you are ${ageIn(FISHER_TIGER_RAID_YEAR)}, Fisher Tiger scales the Red Line and frees the slaves.`,
    perks: [
      'Forced race: Celestial Dragon (only available here)',
      '+500,000,000 ฿',
      'The Marines answer to you: +40 marine rep',
      'Hated: -30 pirate rep, -50 revolutionary rep',
      'Coddled: -2 Strength, -2 Endurance',
      'Raised at court: +1 Charisma',
    ],
    nativeRaces: ['celestial_dragon'],
    raceRule: 'Only Celestial Dragons are born into the noble families of the Holy Land.',
    effects: {
      stats: { strength: -2, endurance: -2, charisma: 1 },
      berries: 500_000_000,
      reputation: { marines: 40, pirates: -30, revolutionaries: -50 },
      flags: { world_noble: true },
    },
  },

  // ── New World ───────────────────────────────────────────────
  {
    id: 'dressrosa',
    name: 'Dressrosa',
    region: 'new_world',
    cost: -3,
    blurb: `Land of love and passion. The Riku family rules for now, but Doflamingo takes the throne in ${DRESSROSA_COUP_YEAR}, and the toys come after.`,
    perks: [
      'HARD START: grants +3 points',
      '+1 Agility, +1 Charisma',
      `Doflamingo takes over in ${DRESSROSA_COUP_YEAR}, when you are ${ageIn(DRESSROSA_COUP_YEAR)}`,
    ],
    effects: {
      stats: { agility: 1, charisma: 1 },
      flags: { dressrosa_native: true },
    },
  },
  {
    id: 'elbaf',
    name: 'Elbaf',
    region: 'new_world',
    cost: 9,
    blurb: 'The warrior homeland of the giants, a land of honor and battle.',
    perks: [
      'Forced race: Giant (included in cost)',
      '+1 Strength, +1 Willpower',
      'Elbaf warrior culture: +5 pirate rep',
    ],
    nativeRaces: ['giant'],
    raceRule: 'Elbaf is a land of giants.',
    effects: {
      stats: { strength: 1, willpower: 1 },
      reputation: { pirates: 5 },
      flags: { elbaf_warrior: true },
    },
  },
  {
    id: 'zou',
    name: 'Zou',
    region: 'new_world',
    cost: 8,
    blurb: "The Mokomo Dukedom, built on the back of the giant elephant Zunesha. Home of the minks, who are born warriors.",
    perks: [
      'Forced race: Mink (included in cost)',
      '+1 Willpower',
      'Guardian training: learn to control Sulong',
      'Zou never stops moving: hard to find, hard to return to',
    ],
    nativeRaces: ['mink'],
    raceRule: 'Only Minks are born on Zou.',
    effects: {
      stats: { willpower: 1 },
      flags: { sulong_training: true },
    },
  },
  {
    id: 'wano',
    name: 'Wano Country',
    region: 'new_world',
    cost: 4,
    blurb: `A closed samurai nation whose swordsmiths forge the finest blades in the world. Kozuki Oden was executed in ${ODEN_EXECUTION_YEAR}, before your memories returned, and Kurozumi Orochi and Kaido now rule unopposed.`,
    perks: [
      '+2 Strength, +2 Willpower',
      'Samurai sword training',
      'Closed borders: hard to leave',
      `Born under Orochi and Kaido: Oden was executed in ${ODEN_EXECUTION_YEAR}, when you were ${ageIn(ODEN_EXECUTION_YEAR)}`,
    ],
    effects: {
      stats: { strength: 2, willpower: 2 },
      flags: { samurai_training: true, wano_sakoku: true },
    },
  },
];

export const BIRTHPLACES_BY_ID = new Map(BIRTHPLACES.map((b) => [b.id, b]));

export function getBirthplace(id: string): BirthplaceDef {
  const b = BIRTHPLACES_BY_ID.get(id);
  if (!b) throw new Error(`Unknown birthplace "${id}"`);
  return b;
}
