/**
 * The game calendar (docs/design/01-time-and-turns.md). Months are 1–12; each
 * month is two turns of two weeks (GameState.half).
 */
export interface GameDate {
  year: number;
  month: number;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTH_SHORT = MONTH_NAMES.map((m) => m.slice(0, 3));

/** Months since year 0, so dates can be compared and subtracted. */
export function monthIndex(d: GameDate): number {
  return d.year * 12 + (d.month - 1);
}

export function fromMonthIndex(i: number): GameDate {
  return { year: Math.floor(i / 12), month: (((i % 12) + 12) % 12) + 1 };
}

export function addMonths(d: GameDate, n: number): GameDate {
  return fromMonthIndex(monthIndex(d) + n);
}

/** Days in each month (the game ignores leap years). */
export const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function daysInMonth(month: number): number {
  return DAYS_IN_MONTH[month - 1] ?? 31;
}

/** "14 March 1500", or "14 March" without a year. */
export function formatBirthday(day: number, month: number, year?: number): string {
  return `${day} ${MONTH_NAMES[month - 1]}${year === undefined ? '' : ` ${year}`}`;
}

/** Whole months from `a` to `b` (negative if `b` is earlier). */
export function monthsBetween(a: GameDate, b: GameDate): number {
  return monthIndex(b) - monthIndex(a);
}

export function compareDates(a: GameDate, b: GameDate): number {
  return monthIndex(a) - monthIndex(b);
}

/** "Mar 1509" */
export function formatDate(d: GameDate): string {
  return `${MONTH_SHORT[d.month - 1]} ${d.year}`;
}

/** The days a two-week block covers: 1–14, then 15 to the month's end. */
export function turnDays(d: GameDate, half: number): [number, number] {
  return half === 0 ? [1, 14] : [15, daysInMonth(d.month)];
}

/** "1–14 March 1509" or "15–31 March 1509". */
export function formatTurn(d: GameDate, half: number): string {
  const [from, to] = turnDays(d, half);
  return `${from}–${to} ${MONTH_NAMES[d.month - 1]} ${d.year}`;
}

/** A log stamp: "Mar 1509 · wk 1–2" for a turn, "Mar 1509" for a month. */
export function formatStamp(d: GameDate, half?: 0 | 1): string {
  const month = formatDate(d);
  return half === undefined ? month : `${month} · wk ${half === 0 ? '1–2' : '3–4'}`;
}

/** "Mar–Aug 1509", or "Nov 1509–Feb 1510" across a new year. */
export function formatSpan(from: GameDate, to: GameDate): string {
  if (compareDates(from, to) === 0) return formatDate(from);
  if (from.year === to.year) return `${MONTH_SHORT[from.month - 1]}–${formatDate(to)}`;
  return `${formatDate(from)}–${formatDate(to)}`;
}

/** Content writes dates as "YYYY-MM" (e.g. "1522-02"). */
export const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function parseDate(s: string): GameDate {
  if (!DATE_PATTERN.test(s)) throw new Error(`Dates are written YYYY-MM, got "${s}"`);
  const [y, m] = s.split('-');
  return { year: Number(y), month: Number(m) };
}
