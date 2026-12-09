import type { GameDate } from './clock';
import type { GameState, LogEntry } from './types';

/** The log keeps the newest entries... */
export const MAX_LOG = 400;
/**
 * ...trimmed back once it runs this far over. Trimming an immer draft array
 * is slow (every entry moves through a proxy), so it's done in batches
 * rather than on every entry once the log is full.
 */
const LOG_SLACK = 100;

/**
 * Mutates a draft: appends to the life log, dropping the oldest entries once
 * it's well past the cap. Stamped with the current turn unless `at` is given (an autopilot
 * summary is stamped with the last month it covers, and with no half unless `entry` gives one).
 */
export function pushLog(state: GameState, entry: Omit<LogEntry, 'year' | 'month' | 'age'>, at?: GameDate): void {
  const when = at ?? currentDate(state);
  const half = at ? undefined : state.half;
  state.log.push({ year: when.year, month: when.month, ...(half === undefined ? {} : { half }), age: state.character.age, ...entry });
  if (state.log.length > MAX_LOG + LOG_SLACK) state.log.splice(0, state.log.length - MAX_LOG);
}

/** Older saves being migrated (before v10) still have `year` instead of `date`. */
function currentDate(state: GameState): GameDate {
  return state.date ?? { year: (state as unknown as { year: number }).year, month: 1 };
}
