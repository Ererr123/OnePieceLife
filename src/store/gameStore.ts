import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { del, get, set } from 'idb-keyval';
import { getContent } from '../content/loader';
import {
  advance,
  newLife,
  resolveChoice,
  setAction,
  setTeacher,
  spendAsi,
  sellFruit,
  startOpening,
  eatHeldFruit,
  SAVE_VERSION,
  STOP_MESSAGES,
  type AdvanceMode,
} from '../engine/life';
import { endLife, INITIAL_META, newAchievements } from '../engine/meta';
import { importSave, migratePersisted } from '../engine/save';
import { setPortrait } from '../engine/portrait';
import { setAppearance } from '../engine/appearance';
import type { ActivityId, Appearance, GameState, MetaState, NewLifeInput, StatKey, Teacher } from '../engine/types';

interface Store {
  game: GameState | null;
  meta: MetaState;
  /** Achievement ids unlocked since the player last dismissed them. */
  toasts: string[];
  /** Prestige earned by the life that just ended (shown on death screen). */
  lastPrestige: number | null;
  /** Why autopilot last stopped early (shown under the time controls), if it did. */
  stopNote: string | null;
  /** True once the saved game has been loaded (or loading failed). */
  ready: boolean;
  /** Why loading the save failed, if it did. */
  loadError: string | null;

  startLife: (input: NewLifeInput) => void;
  /** Let time pass: one two-week turn (autopilot modes exist in the engine, unused for now). */
  advance: (mode: AdvanceMode) => void;
  choose: (index: number) => void;
  /** Choose what to do these two weeks. */
  setAction: (id: ActivityId) => void;
  /** Join or leave a dojo. */
  setTeacher: (teacher: Teacher) => void;
  improve: (stat: StatKey) => void;
  sellFruit: (index: number) => void;
  eatFruit: (index: number) => void;
  /** Set (data URL) or remove (null) the wanted-poster photo. */
  setPortrait: (portrait: string | null) => void;
  /** Change how you look (the character sheet). */
  setAppearance: (part: Partial<Appearance>) => void;
  finishLife: () => void;
  dismissToasts: () => void;
  loadSave: (json: string) => void;
  hardReset: () => void;
}

const SAVE_KEY = 'one-piece-life';
/** Where an unreadable save is copied before anything can replace it. */
export const BACKUP_KEY = `${SAVE_KEY}:unreadable-backup`;

/**
 * IndexedDB storage that refuses to write while the stored save couldn't be
 * read. Zustand's persist writes on every setState, including the one that
 * reports the load error, so without this guard the unreadable save would be
 * replaced by an empty game before the player could export or recover it.
 */
const idbStorage: StateStorage = {
  getItem: async (name) => (await get<string>(name)) ?? null,
  setItem: (name, value) => (useGame.getState().loadError ? undefined : set(name, value)),
  removeItem: (name) => del(name),
};

/** Copies the raw stored save aside so it survives the player starting over. */
async function backUpUnreadableSave(): Promise<void> {
  try {
    const raw = await get<string>(SAVE_KEY);
    if (raw !== undefined) await set(BACKUP_KEY, raw);
  } catch {
    // IndexedDB itself is unavailable; there's nothing to back up.
  }
}

export const useGame = create<Store>()(
  persist(
    (setState, getState) => {
      /** Apply a new game state, award achievements, handle death. */
      const commit = (game: GameState) => {
        const { meta } = getState();
        const unlocked = newAchievements(game, meta);
        const nextMeta = unlocked.length
          ? { ...meta, achievements: [...meta.achievements, ...unlocked] }
          : meta;
        let lastPrestige = getState().lastPrestige;
        let finalMeta = nextMeta;
        if (!game.character.alive && lastPrestige === null) {
          const before = nextMeta.prestige;
          finalMeta = endLife(game, nextMeta);
          lastPrestige = finalMeta.prestige - before;
        }
        setState((s) => ({
          game,
          meta: finalMeta,
          lastPrestige,
          toasts: unlocked.length ? [...s.toasts, ...unlocked] : s.toasts,
        }));
      };

      return {
        game: null,
        meta: INITIAL_META,
        toasts: [],
        lastPrestige: null,
        stopNote: null,
        ready: false,
        loadError: null,

        // Starting a life, importing or resetting is the player choosing to
        // move on from an unreadable save, so saving is switched back on.
        // The life opens on its awakening scene (docs/design/02-openings.md).
        startLife: (input) =>
          setState({
            game: startOpening(newLife(input, getState().meta), getContent()),
            lastPrestige: null,
            loadError: null,
            stopNote: null,
          }),
        advance: (mode) => {
          const g = getState().game;
          if (!g) return;
          const r = advance(g, getContent(), mode);
          commit(r.state);
          // A stop the player can see anyway (an event's modal, death) needs no note.
          setState({ stopNote: r.stop === 'done' || r.stop === 'event' || r.stop === 'dead' ? null : STOP_MESSAGES[r.stop] });
        },
        choose: (index) => {
          const g = getState().game;
          if (g) commit(resolveChoice(g, getContent(), index));
        },
        sellFruit: (index) => {
          const g = getState().game;
          if (g) commit(sellFruit(g, index));
        },
        eatFruit: (index) => {
          const g = getState().game;
          if (g) commit(eatHeldFruit(g, index));
        },
        setPortrait: (portrait) => {
          const g = getState().game;
          if (g) setState({ game: setPortrait(g, portrait) });
        },
        setAppearance: (part) => {
          const g = getState().game;
          if (g) setState({ game: setAppearance(g, part) });
        },
        improve: (stat) => {
          const g = getState().game;
          if (g) commit(spendAsi(g, stat));
        },
        setAction: (id) => {
          const g = getState().game;
          if (g) setState({ game: setAction(g, id) });
        },
        setTeacher: (teacher) => {
          const g = getState().game;
          if (g) setState({ game: setTeacher(g, teacher) });
        },
        finishLife: () => setState({ game: null, lastPrestige: null, stopNote: null }),
        dismissToasts: () => setState({ toasts: [] }),
        loadSave: (json) => {
          const { game, meta } = importSave(json);
          setState({ game, meta, lastPrestige: null, toasts: [], loadError: null });
        },
        hardReset: () =>
          setState({ game: null, meta: INITIAL_META, lastPrestige: null, toasts: [], loadError: null }),
      };
    },
    {
      name: SAVE_KEY,
      version: SAVE_VERSION,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({ game: s.game, meta: s.meta, lastPrestige: s.lastPrestige }),
      // Only called when the stored version differs from SAVE_VERSION...
      migrate: (persisted) => migratePersisted(persisted) as Store,
      // ...so saves already at the current version are validated here. A
      // damaged save then shows the load-error banner instead of crashing.
      merge: (persisted, current) =>
        persisted === undefined ? current : { ...current, ...migratePersisted(persisted) },
      // Runs after loading whether it succeeded or failed, so the UI never
      // hangs on "Loading save…" (e.g. IndexedDB blocked in an iframe).
      onRehydrateStorage: () => (_state, error) => {
        if (error) void backUpUnreadableSave();
        useGame.setState({
          ready: true,
          loadError: error ? (error instanceof Error ? error.message : String(error)) : null,
        });
      },
    },
  ),
);
