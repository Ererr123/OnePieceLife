import type { GameState, LogEntry } from './types';

const MAX_LOG = 400;

/** Mutates a draft: appends to the life log, dropping the oldest entries past the cap. */
export function pushLog(state: GameState, entry: Omit<LogEntry, 'year' | 'age'>): void {
  state.log.push({ year: state.year, age: state.character.age, ...entry });
  if (state.log.length > MAX_LOG) state.log.splice(0, state.log.length - MAX_LOG);
}
