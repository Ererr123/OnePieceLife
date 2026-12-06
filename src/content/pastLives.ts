import type { Gender } from '../engine/types';
import type { Effects } from './schema';

/*
 * Who you were before you died (the job list follows Lilith's Throne's
 * player backgrounds). Everyone remembers the whole story, up to the latest
 * chapter.
 * The MC is always an orphan in this world: every relationship is made in play.
 */

export interface PastLifeDef {
  id: string;
  name: string;
  /** "In your last life you were ___". */
  role: string;
  /** Overrides role by gender (maid / butler). */
  roleByGender?: Partial<Record<Gender, string>>;
  blurb: string;
  advantages: string[];
  /**
   * Applied at birth. Keep in sync with the text. The `past_life_<id>` flag
   * is a hook for later systems (skills, events).
   */
  effects: Effects;
  /** Extra creation points. */
  bonusPoints?: number;
  /** Shown in the log after you wake up. */
  recollection: string;
}

export const PAST_LIVES: PastLifeDef[] = [
  {
    id: 'unemployed',
    name: 'Unemployed',
    role: 'out of work',
    blurb: 'Between jobs for a while. Lots of free time, and you spent all of it thinking about what you would do differently.',
    advantages: ['+1 creation point: all that free time went into planning'],
    effects: { flags: { past_life_unemployed: true } },
    bonusPoints: 1,
    recollection: 'You had nothing going for you back then. Here, you have a head start on the whole world.',
  },
  {
    id: 'office_worker',
    name: 'Office Worker',
    role: 'an office worker',
    blurb: 'Twelve-hour days, a two-hour commute, and a truck you never saw coming.',
    advantages: ['+1 Willpower: you survived years of overtime'],
    effects: { stats: { willpower: 1 }, flags: { past_life_office_worker: true } },
    recollection: 'You remember spreadsheets, cold coffee, and headlights. You are not going back to that.',
  },
  {
    id: 'student',
    name: 'Student',
    role: 'a student',
    blurb: 'A university student who had not even picked a major yet. You never stopped learning.',
    advantages: ['+1 Intellect'],
    effects: { stats: { intellect: 1 }, flags: { past_life_student: true } },
    recollection: 'You were still learning when you died. Good. This world has a lot to teach.',
  },
  {
    id: 'musician',
    name: 'Musician',
    role: 'a musician',
    blurb: 'You played half a dozen instruments and could carry a tune anywhere. Every crew needs a musician.',
    advantages: ['+1 Charisma'],
    effects: { stats: { charisma: 1 }, flags: { past_life_musician: true } },
    recollection: 'Songs from another world are still in your head. Nobody here has ever heard them.',
  },
  {
    id: 'teacher',
    name: 'Teacher',
    role: 'a teacher',
    blurb: 'You taught at a school for years. Patient, firm, and very good at getting people to listen.',
    advantages: ['+1 Willpower'],
    effects: { stats: { willpower: 1 }, flags: { past_life_teacher: true } },
    recollection: 'You still know how to make a room full of unruly kids listen. Pirates can’t be much harder.',
  },
  {
    id: 'writer',
    name: 'Writer',
    role: 'a writer',
    blurb: 'You were months into a novel when you died. You notice details, and you know how a story is supposed to go.',
    advantages: ['+1 Intellect'],
    effects: { stats: { intellect: 1 }, flags: { past_life_writer: true } },
    recollection: 'You always wanted to write an epic. Now you get to live one, and rewrite it.',
  },
  {
    id: 'chef',
    name: 'Chef',
    role: 'a chef',
    blurb: 'Head chef of a busy restaurant, feeding hundreds a night. Every crew needs a cook.',
    advantages: ['+1 Charisma: good food makes friends'],
    effects: { stats: { charisma: 1 }, flags: { past_life_chef: true } },
    recollection: 'You still know a hundred recipes by heart, and how to make cheap fish taste like a feast.',
  },
  {
    id: 'construction_worker',
    name: 'Construction Worker',
    role: 'a construction worker',
    blurb: 'A skilled builder who could frame a house in a week. Water 7 would love you.',
    advantages: ['+1 Endurance'],
    effects: { stats: { endurance: 1 }, flags: { past_life_construction_worker: true } },
    recollection: 'Your hands remember how to build. Ships are just buildings that float.',
  },
  {
    id: 'soldier',
    name: 'Soldier',
    role: 'a soldier',
    blurb: 'Years of drills, discipline and live fire. You know how to fight, and how to keep your head when it goes wrong.',
    advantages: ['+1 Strength'],
    effects: { stats: { strength: 1 }, flags: { past_life_soldier: true } },
    recollection: 'Your body is small and new, but the drills are still in your head. So is the discipline.',
  },
  {
    id: 'athlete',
    name: 'Athlete',
    role: 'an athlete',
    blurb: 'A pro athlete training for your next big event. You know how to push a body to its limit.',
    advantages: ['+1 Agility'],
    effects: { stats: { agility: 1 }, flags: { past_life_athlete: true } },
    recollection: 'You know exactly how to train a body. This one is going to get very, very strong.',
  },
  {
    id: 'aristocrat',
    name: 'Aristocrat',
    role: 'an aristocrat',
    blurb: 'Old money. You never worked a day, but you know how the powerful talk, dress and think.',
    advantages: ['+1 Charisma'],
    effects: { stats: { charisma: 1 }, flags: { past_life_aristocrat: true } },
    recollection: 'You know how nobles think. The Celestial Dragons are just nobles with worse manners.',
  },
  {
    id: 'maid_butler',
    name: 'Maid / Butler',
    role: 'in service',
    blurb: 'You kept a wealthy family’s mansion running, quietly and perfectly. Nobody ever notices the help.',
    advantages: ['+1 Agility'],
    effects: { stats: { agility: 1 }, flags: { past_life_maid_butler: true } },
    roleByGender: { female: 'a maid', male: 'a butler', nonbinary: 'a housekeeper' },
    recollection: 'You learned to move without being noticed. In a world full of secrets, that is a weapon.',
  },
];

export const DEFAULT_PAST_LIFE = 'office_worker';

export const PAST_LIVES_BY_ID = new Map(PAST_LIVES.map((p) => [p.id, p]));

export function getPastLife(id: string): PastLifeDef {
  const p = PAST_LIVES_BY_ID.get(id);
  if (!p) throw new Error(`Unknown past life "${id}"`);
  return p;
}
