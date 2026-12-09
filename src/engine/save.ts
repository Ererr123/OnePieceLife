import { produce } from 'immer';
import { z } from 'zod';
import { BIRTHPLACES_BY_ID } from '../content/birthplaces';
import { DEFAULT_PAST_LIFE, getPastLife, PAST_LIVES_BY_ID } from '../content/pastLives';
import { getVariant } from '../content/races';
import { applyEffects } from './effects';
import { DEFAULT_ACTION, emptySubjects, SAVE_VERSION } from './life';
import { daysInMonth } from './clock';
import { Rng } from './rng';
import { asiPointsUpTo, BASE_STAT, HUMAN_CAP, levelForXp, naturalLimit, STAT_MIN, trainingThreshold, XP_PER_YEAR } from './stats';
import { DEFAULT_START_AGE } from './timeline';
import { INITIAL_META } from './meta';
import { isValidPortrait } from './portrait';
import { isValidAppearance, rollAppearance } from './appearance';
import { ACTIVITIES_BY_ID, blockedReason } from './activities';
import {
  FACTIONS,
  GENDERS,
  RACES,
  REGIONS,
  STAT_KEYS,
  SUBJECTS,
  TEACHERS,
  type ActivityId,
  type Character,
  type GameState,
  type MetaState,
  type Race,
  type StatKey,
  type Stats,
} from './types';

const REMOVED_RACES = ['longarm', 'longleg'];
/** Yearly turns before v10: 3 actions a year, 5 XP each (v6 credits these). */
const V9_ACTIONS_PER_YEAR = 3;
const V9_XP_PER_ACTION = 5;
/** Highest stat on the 0–100 scale used before save v6. */
const OLD_STAT_MAX = 100;

export interface SaveFile {
  format: 'one-piece-life-save';
  version: number;
  exportedAt: string;
  game: GameState | null;
  meta: MetaState;
}

/**
 * Upgrades older saves step by step. When the GameState shape changes,
 * bump SAVE_VERSION and add a case here.
 */
export function migrateGame(game: GameState | null): GameState | null {
  if (!game) return null;
  if (typeof game.version !== 'number') throw new Error('Save has no version number.');
  let g: GameState = { ...game };
  // v1 had `sea` instead of birthplace/race/gender. There's no sensible way
  // to invent those, so the in-progress life is dropped (meta is kept).
  if (g.version < 2) return null;
  // v3 added startingBounty; nothing could start with a bounty before Ohara.
  if (g.version < 3) {
    g = { ...g, version: 3, character: { ...g.character, startingBounty: 0 } };
  }
  // v4 removed the Longarm/Longleg tribes (→ Human) and added race variants.
  // The default variant's effects are applied so the character really has it.
  // Stats are still on the old 0–100 scale here (v6 rescales them), so the
  // stat deltas are added within that range: applyEffects would clamp to 30.
  if (g.version < 4) {
    g = produce(g, (d) => {
      const oldRace = d.character.race as string;
      const race: Race = REMOVED_RACES.includes(oldRace) ? 'human' : (oldRace as Race);
      const variant = getVariant(race);
      d.character.race = race;
      d.character.raceVariant = variant?.id ?? null;
      if (variant) {
        const { stats, ...rest } = variant.effects;
        for (const [k, delta] of Object.entries(stats ?? {})) {
          const key = k as StatKey;
          d.character.stats[key] = Math.min(OLD_STAT_MAX, Math.max(0, d.character.stats[key] + delta));
        }
        applyEffects(d, rest);
      }
      d.version = 4;
    });
  }
  // v5 added the Will of D.; no older life could have bought it.
  if (g.version < 5) {
    g = { ...g, version: 5, character: { ...g.character, willOfD: false } };
  }
  // v6 moved stats to a D&D-style 1–30 scale and added training progress,
  // XP and ability score improvements. Old 0–100 scores (base 5) are mapped
  // onto the new scale; routine XP for the years already lived is credited.
  if (g.version < 6) {
    g = produce(g, (d) => {
      const ch = d.character;
      for (const k of STAT_KEYS) {
        const old = ch.stats[k];
        ch.stats[k] = Math.min(HUMAN_CAP, Math.max(STAT_MIN, Math.round(BASE_STAT + (old - 5) / 5)));
      }
      ch.training = Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as Stats;
      const years = Math.max(0, ch.age - DEFAULT_START_AGE);
      ch.xp = years * (XP_PER_YEAR + V9_ACTIONS_PER_YEAR * V9_XP_PER_ACTION);
      ch.asiPoints = asiPointsUpTo(levelForXp(ch.xp));
      d.version = 6;
    });
  }
  // v7 added carried (uneaten) fruits.
  if (g.version < 7) {
    g = { ...g, version: 7, character: { ...g.character, heldFruits: [] } };
  }
  // v8 added past lives. Older characters become office workers (the
  // default), with the past life's bonus.
  if (g.version < 8) {
    g = produce(g, (d) => {
      d.character.pastLife = DEFAULT_PAST_LIFE;
      applyEffects(d, getPastLife(DEFAULT_PAST_LIFE).effects);
      d.version = 8;
    });
  }
  // v9 added an optional uploaded wanted-poster photo.
  if (g.version < 9) {
    g = { ...g, version: 9, character: { ...g.character, portrait: null } };
  }
  // v10 moved from yearly turns to months (docs/design/11-build-plan.md#save-migration-v9--v10).
  if (g.version < 10) g = migrateToMonths(g);
  // v11 added the day of the month you were born (rolled from the save's RNG).
  if (g.version < 11) {
    const rng = new Rng(g.rngState);
    const birthDay = rng.int(1, daysInMonth(g.character.birthMonth));
    g = { ...g, version: 11, rngState: rng.state, character: { ...g.character, birthDay } };
  }
  // v12 added growth (docs/design/15-growth.md): momentum, a teacher, a fight record.
  if (g.version < 12) {
    const momentum = Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as Stats;
    g = { ...g, version: 12, character: { ...g.character, momentum, teacher: 'self', fights: { won: 0, lost: 0 } } };
  }
  // v13 split the month into two-week turns (one activity each) and added
  // appearance. Bed rest counts in turns now; the look is rolled from the
  // save's RNG state on dice of its own, so the game's dice don't move.
  if (g.version < 13) {
    const ch = g.character;
    g = {
      ...g,
      version: 13,
      half: 0,
      monthTrained: [],
      character: {
        ...ch,
        bedridden: ch.bedridden * 2,
        appearance: rollAppearance(g.rngState, ch.race, ch.gender),
      },
    };
  }
  // v14 dropped the two-slot routine and its fallback: you pick one action per
  // two-week turn. The first slot's activity carries over if you can still do it.
  if (g.version < 14) {
    const { routine, ...rest } = g as GameState & { routine?: OldRoutine };
    const early = routine?.early;
    const action = early && ACTIVITIES_BY_ID.has(early) && !blockedReason(g.character, early) ? early : DEFAULT_ACTION;
    g = { ...rest, version: 14, action };
  }
  // v16: living costs are gone: no upkeep, no lifestyles, no carer (a v15 save
  // from the short-lived carer build has `carerUntil` too).
  if (g.version < 16) {
    const { lifestyle: _l, carerUntil: _c, ...character } = g.character as Character & { lifestyle?: unknown; carerUntil?: unknown };
    g = { ...g, version: 16, character };
  }
  if (g.version > SAVE_VERSION) {
    throw new Error(`Save is from a newer version (${g.version}) of the game.`);
  }
  // Copy rather than assign: `g` may be frozen by immer after a migration step.
  return { ...g, version: SAVE_VERSION };
}

/**
 * v9 progress toward the next point, as the same fraction of the v10 cost:
 * v9 points cost the score (min 4), doubled past the natural limit.
 */
function convertProgress(ch: Character, k: StatKey): number {
  const score = ch.stats[k];
  const limit = naturalLimit(ch, k);
  const v9Cost = Math.max(4, score) * (score >= limit ? 2 : 1);
  const now = trainingThreshold(score, limit);
  return Math.min(now - 1, Math.round((ch.training[k] / v9Cost) * now));
}

/** The shape of the fields v10 replaced. */
interface V9Fields {
  year: number;
  actionsLeft: number;
  eventHistory: Record<string, number>;
}

/**
 * v9 → v10: the year becomes a date in the character's birth month (rolled
 * from the save's RNG), actions become a routine, event history gets months,
 * training progress scales with the new thresholds, and the new needs start
 * at their defaults.
 */
/** The v10–v13 plan: an activity for each half of the month, and a fallback. */
const V10_ROUTINE = { early: 'train_strength', late: 'live', fallback: 'rest' } as const;
type OldRoutine = { early: ActivityId; late: ActivityId; fallback: ActivityId };

function migrateToMonths(game: GameState): GameState {
  const old = game as unknown as GameState & V9Fields;
  const rng = new Rng(old.rngState);
  const birthMonth = rng.int(1, 12);
  const { year, actionsLeft: _a, ...rest } = old;
  const ch = old.character;
  return {
    ...rest,
    version: 10,
    rngState: rng.state,
    date: { year, month: birthMonth },
    character: {
      ...ch,
      birthMonth,
      fatigue: 0,
      morale: 60,
      bedridden: 0,
      subjects: emptySubjects(),
      training: Object.fromEntries(STAT_KEYS.map((k) => [k, convertProgress(ch, k)])) as Stats,
    },
    eventHistory: Object.fromEntries(Object.entries(old.eventHistory).map(([id, y]) => [id, { year: y, month: 1 }])),
    eventQueue: [],
    routine: { ...V10_ROUTINE },
    eventStreak: 0,
  } as unknown as GameState;
}

export function migrateMeta(meta: Partial<MetaState> | undefined): MetaState {
  return { ...INITIAL_META, ...meta };
}

// ── Validation ───────────────────────────────────────────────────
// Checks the shape of a (migrated) save so a corrupt or hand-edited file is
// rejected on import instead of crashing the game on every reload.

const num = z.number().finite();
const flags = z.record(z.string(), z.union([z.boolean(), z.number(), z.string()]));

const dateSchema = z.object({ year: num, month: num.int().min(1).max(12) });
const activity = z.string().refine((id) => ACTIVITIES_BY_ID.has(id as ActivityId), 'unknown activity');

const statsSchema = z.object(
  Object.fromEntries(STAT_KEYS.map((k) => [k, num])) as Record<(typeof STAT_KEYS)[number], typeof num>,
);

const gameSchema = z.looseObject({
  version: z.literal(SAVE_VERSION),
  rngState: num,
  date: dateSchema,
  half: z.union([z.literal(0), z.literal(1)]),
  monthTrained: z.array(z.enum(STAT_KEYS)),
  character: z.looseObject({
    name: z.string(),
    age: num,
    birthYear: num,
    birthMonth: num.int().min(1).max(12),
    birthDay: num.int().min(1).max(31),
    gender: z.enum(GENDERS),
    race: z.enum(RACES),
    raceVariant: z.string().nullable(),
    birthplace: z.string().refine((id) => BIRTHPLACES_BY_ID.has(id), 'unknown birthplace'),
    region: z.enum(REGIONS),
    willOfD: z.boolean(),
    pastLife: z.string().refine((id) => PAST_LIVES_BY_ID.has(id), 'unknown past life'),
    stats: statsSchema,
    training: statsSchema,
    xp: num.nonnegative(),
    asiPoints: num.nonnegative(),
    health: num,
    fatigue: num.min(0).max(100),
    morale: num.min(0).max(100),
    bedridden: num.nonnegative(),
    momentum: statsSchema,
    teacher: z.enum(TEACHERS),
    fights: z.object({ won: num.nonnegative(), lost: num.nonnegative() }),
    subjects: z.object(Object.fromEntries(SUBJECTS.map((k) => [k, num])) as Record<(typeof SUBJECTS)[number], typeof num>),
    berries: num,
    bounty: num,
    startingBounty: num,
    reputation: z.object(Object.fromEntries(FACTIONS.map((f) => [f, num])) as Record<(typeof FACTIONS)[number], typeof num>),
    devilFruit: z.string().nullable(),
    heldFruits: z.array(z.string()),
    flags,
    alive: z.boolean(),
    causeOfDeath: z.string().nullable(),
    lifespan: num,
    portrait: z.string().refine(isValidPortrait, 'portrait is too large or not a JPEG/WebP image').nullable(),
    appearance: z.object({
      hairColor: z.string(),
      hairStyle: z.string(),
      eyeColor: z.string(),
      skin: z.string(),
      adultHeight: num,
    }),
  }).refine((ch) => isValidAppearance(ch as Character, ch.appearance as Character['appearance']), {
    message: 'appearance has an unknown look or a height out of range',
    path: ['appearance'],
  }),
  worldFlags: flags,
  log: z.array(z.looseObject({ year: num, month: num.optional(), half: z.union([z.literal(0), z.literal(1)]).optional(), age: num, text: z.string() })),
  pendingEvent: z
    .object({
      eventId: z.string(),
      previous: z
        .object({
          choice: z.string(),
          result: z.enum(['success', 'failure']).optional(),
          text: z.string(),
          effects: z.string(),
        })
        .optional(),
    })
    .nullable(),
  eventQueue: z.array(z.string()),
  action: activity,
  eventStreak: num.nonnegative(),
  eventHistory: z.record(z.string(), dateSchema),
});

const metaSchema = z.looseObject({
  prestige: num,
  totalPrestigeEarned: num,
  livesLived: num,
  achievements: z.array(z.string()),
  bestBounty: num,
  oldestAge: num,
});

function describeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 3)
    .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('; ');
}

/** Throws a readable error if a migrated game/meta isn't a valid save. */
export function validateSave(game: GameState | null, meta: MetaState): void {
  if (game) {
    const r = gameSchema.safeParse(game);
    if (!r.success) throw new Error(`Save file is damaged (${describeIssues(r.error)}).`);
  }
  const m = metaSchema.safeParse(meta);
  if (!m.success) throw new Error(`Save file is damaged (${describeIssues(m.error)}).`);
}

/** What the zustand persist middleware stores. */
export interface PersistedState {
  game: GameState | null;
  meta: MetaState;
  lastPrestige: number | null;
}

/**
 * Migrates state saved by an older version of the game in the browser.
 * Throws if it can't be read; the store reports that to the player.
 */
export function migratePersisted(persisted: unknown): PersistedState {
  const p = (persisted ?? {}) as Partial<PersistedState>;
  const game = migrateGame(p.game ?? null);
  const meta = migrateMeta(p.meta);
  validateSave(game, meta);
  return { game, meta, lastPrestige: p.lastPrestige ?? null };
}

export function exportSave(game: GameState | null, meta: MetaState): string {
  const file: SaveFile = {
    format: 'one-piece-life-save',
    version: SAVE_VERSION,
    exportedAt: new Date().toISOString(),
    game,
    meta,
  };
  return JSON.stringify(file, null, 2);
}

export function importSave(json: string): { game: GameState | null; meta: MetaState } {
  const data = JSON.parse(json) as Partial<SaveFile>;
  if (data.format !== 'one-piece-life-save') throw new Error('Not a One Piece Life save file.');
  const game = migrateGame(data.game ?? null);
  const meta = migrateMeta(data.meta);
  validateSave(game, meta);
  return { game, meta };
}
