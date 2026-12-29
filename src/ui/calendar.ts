/**
 * The calendar's days, worked out on the host's day keys alone (`localDayKey`:
 * `YYYY-MM-DD`), so no timezone or clock change can move one: a key is read
 * as a date in UTC, where every day has 24 hours.
 */
const DAY = 86_400_000;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The days of the week, from Monday. */
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

const at = (day: string): number => Date.parse(`${day}T00:00:00Z`);
const key = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/** Which day of the week `day` is, 0 for Monday. */
const weekday = (day: string): number => (new Date(at(day)).getUTCDay() + 6) % 7;

/** The day `n` days after `day`, or before it. */
export const dayAfter = (day: string, n: number): string => key(at(day) + n * DAY);

/** The month of `day`, as `YYYY-MM`. */
export const monthOf = (day: string): string => day.slice(0, 7);

/** The month `n` months after `month`, or before it. */
export function monthAfter(month: string, n: number): string {
  const d = new Date(at(`${month}-01`));
  d.setUTCMonth(d.getUTCMonth() + n);
  return monthOf(key(d.getTime()));
}

/** `month`'s name and year: `December 2026`. */
export const monthName = (month: string): string => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;

/** `day` in words, its year said once it is not `today`'s: `Wednesday 23 December`. */
export function dayName(day: string, today: string): string {
  const year = day.slice(0, 4);
  return `${WEEKDAYS[weekday(day)]} ${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}${year === today.slice(0, 4) ? '' : ` ${year}`}`;
}

/** The six weeks that hold `month`, from the Monday on or before its first: always six, so the page under them stands still from month to month. */
export function weeksOf(month: string): readonly string[] {
  const first = `${month}-01`;
  return Array.from({ length: 42 }, (_, i) => dayAfter(first, i - weekday(first)));
}
