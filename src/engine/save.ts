import { produce } from 'immer';
import { z } from 'zod';
import { BIRTHPLACES_BY_ID } from '../content/birthplaces';
import { DEFAULT_PAST_LIFE, getPastLife, PAST_LIVES_BY_ID } from '../content/pastLives';
import { getVariant } from '../content/races';
import { applyEffects } from './effects';
import { ACTIONS_PER_YEAR, SAVE_VERSION } from './life';
import { asiPointsUpTo, BASE_STAT, HUMAN_CAP, levelForXp, STAT_MIN, XP_PER_ACTION, XP_PER_YEAR } from './stats';
import { DEFAULT_START_AGE } from './timeline';
import { INITIAL_META } from './meta';
import { isValidPortrait } from './portrait';
import {
  FACTIONS,
  GENDERS,
  RACES,
  REGIONS,
  STAT_KEYS,
  type GameState,
  type MetaState,
  type Race,
  type StatKey,
  type Stats,
} from './types';

const REMOVED_RACES = ['longarm', 'longleg'];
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
      ch.xp = years * (XP_PER_YEAR + ACTIONS_PER_YEAR * XP_PER_ACTION);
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
  if (g.version > SAVE_VERSION) {
    throw new Error(`Save is from a newer version (${g.version}) of the game.`);
  }
  // Copy rather than assign: `g` may be frozen by immer after a migration step.
  return { ...g, version: SAVE_VERSION };
}

export function migrateMeta(meta: Partial<MetaState> | undefined): MetaState {
  return { ...INITIAL_META, ...meta };
}

// ── Validation ───────────────────────────────────────────────────
// Checks the shape of a (migrated) save so a corrupt or hand-edited file is
// rejected on import instead of crashing the game on every reload.

const num = z.number().finite();
const flags = z.record(z.string(), z.union([z.boolean(), z.number(), z.string()]));

const statsSchema = z.object(
  Object.fromEntries(STAT_KEYS.map((k) => [k, num])) as Record<(typeof STAT_KEYS)[number], typeof num>,
);

const gameSchema = z.looseObject({
  version: z.literal(SAVE_VERSION),
  rngState: num,
  year: num,
  character: z.looseObject({
    name: z.string(),
    age: num,
    birthYear: num,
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
  }),
  worldFlags: flags,
  log: z.array(z.looseObject({ year: num, age: num, text: z.string() })),
  pendingEvent: z.object({ eventId: z.string() }).nullable(),
  actionsLeft: num,
  eventHistory: z.record(z.string(), num),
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
