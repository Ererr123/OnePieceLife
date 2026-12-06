import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { del, get, set } from 'idb-keyval';
import { getContent } from '../content/loader';
import {
  ageUp,
  doAction,
  newLife,
  resolveChoice,
  spendAsi,
  sellFruit,
  eatHeldFruit,
  SAVE_VERSION,
  type ActionId,
} from '../engine/life';
import { endLife, INITIAL_META, newAchievements } from '../engine/meta';
import { importSave, migratePersisted } from '../engine/save';
import type { GameState, MetaState, NewLifeInput, StatKey } from '../engine/types';

interface Store {
  game: GameState | null;
  meta: MetaState;
  /** Achievement ids unlocked since the player last dismissed them. */
  toasts: string[];
  /** Prestige earned by the life that just ended (shown on death screen). */
  lastPrestige: number | null;
  /** True once the saved game has been loaded (or loading failed). */
  ready: boolean;
  /** Why loading the save failed, if it did. */
  loadError: string | null;

  startLife: (input: NewLifeInput) => void;
  ageUp: () => void;
  choose: (index: number) => void;
  act: (id: ActionId) => void;
  improve: (stat: StatKey) => void;
  sellFruit: (index: number) => void;
  eatFruit: (index: number) => void;
  finishLife: () => void;
  dismissToasts: () => void;
  loadSave: (json: string) => void;
  hardReset: () => void;
}

const idbStorage: StateStorage = {
  getItem: async (name) => (await get<string>(name)) ?? null,
  setItem: (name, value) => set(name, value),
  removeItem: (name) => del(name),
};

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
        ready: false,
        loadError: null,

        startLife: (input) =>
          setState({ game: newLife(input, getState().meta), lastPrestige: null }),
        ageUp: () => {
          const g = getState().game;
          if (g) commit(ageUp(g, getContent()));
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
        improve: (stat) => {
          const g = getState().game;
          if (g) commit(spendAsi(g, stat));
        },
        act: (id) => {
          const g = getState().game;
          if (g) commit(doAction(g, id));
        },
        finishLife: () => setState({ game: null, lastPrestige: null }),
        dismissToasts: () => setState({ toasts: [] }),
        loadSave: (json) => {
          const { game, meta } = importSave(json);
          setState({ game, meta, lastPrestige: null, toasts: [], loadError: null });
        },
        hardReset: () => setState({ game: null, meta: INITIAL_META, lastPrestige: null, toasts: [] }),
      };
    },
    {
      name: 'one-piece-life',
      version: SAVE_VERSION,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({ game: s.game, meta: s.meta, lastPrestige: s.lastPrestige }),
      migrate: (persisted) => migratePersisted(persisted) as Store,
      // Runs after loading whether it succeeded or failed, so the UI never
      // hangs on "Loading save…" (e.g. IndexedDB blocked in an iframe).
      onRehydrateStorage: () => (_state, error) => {
        useGame.setState({
          ready: true,
          loadError: error ? (error instanceof Error ? error.message : String(error)) : null,
        });
      },
    },
  ),
);
