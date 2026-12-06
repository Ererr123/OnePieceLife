/**
 * The store's save loading, with IndexedDB replaced by an in-memory map.
 * An unreadable save must survive until the player chooses to move on.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SAVE_VERSION } from '../engine/life';
import { freshLife, lifeInput } from './fixtures';

const db = new Map<string, unknown>();
vi.mock('idb-keyval', () => ({
  get: async (k: string) => db.get(k),
  set: async (k: string, v: unknown) => void db.set(k, v),
  del: async (k: string) => void db.delete(k),
}));

const KEY = 'one-piece-life';
const stored = (state: unknown, version = SAVE_VERSION) => JSON.stringify({ state, version });

/** Imports a fresh copy of the store and waits until it has tried to load. */
async function loadStore() {
  vi.resetModules();
  const mod = await import('../store/gameStore');
  await vi.waitFor(() => expect(mod.useGame.getState().ready).toBe(true));
  await new Promise((r) => setTimeout(r, 0)); // let any pending writes land
  return mod;
}

beforeEach(() => db.clear());

describe('store save loading', () => {
  it('loads a valid current-version save', async () => {
    const game = freshLife();
    db.set(KEY, stored({ game, meta: { prestige: 3 }, lastPrestige: null }));
    const { useGame } = await loadStore();
    expect(useGame.getState().loadError).toBeNull();
    expect(useGame.getState().game!.character.name).toBe(game.character.name);
  });

  it('rejects a damaged save at the current version instead of loading it', async () => {
    const game = { ...freshLife(), character: { ...freshLife().character, stats: null } };
    db.set(KEY, stored({ game, meta: {}, lastPrestige: null }));
    const { useGame } = await loadStore();
    expect(useGame.getState().loadError).toMatch(/damaged/);
    expect(useGame.getState().game).toBeNull();
  });

  it('keeps an unreadable save (and a backup) until the player starts a new life', async () => {
    const raw = stored({ game: { ...freshLife(), version: SAVE_VERSION + 1 }, meta: {}, lastPrestige: null }, SAVE_VERSION + 1);
    db.set(KEY, raw);
    const { useGame, BACKUP_KEY } = await loadStore();
    expect(useGame.getState().loadError).toMatch(/newer version/);
    useGame.getState().dismissToasts(); // any setState would have written
    await new Promise((r) => setTimeout(r, 0));
    expect(db.get(KEY)).toBe(raw);
    expect(db.get(BACKUP_KEY)).toBe(raw);

    useGame.getState().startLife(lifeInput());
    await new Promise((r) => setTimeout(r, 0));
    expect(useGame.getState().loadError).toBeNull();
    expect(db.get(KEY)).not.toBe(raw);
    expect(db.get(BACKUP_KEY)).toBe(raw);
  });
});
