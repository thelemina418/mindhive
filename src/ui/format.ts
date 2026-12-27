import { wholeMinutes } from '../engine/engine';

/** Seconds as whole minutes, rounded: the engine's, so the UI and the return report round alike. */
export { wholeMinutes };

/** The clock as `M:SS`, rounded up to the whole second (a count-up passes whole seconds already); minutes run past 60. */
export function timer(seconds: number): string {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The longest time a cell's number is written in seconds: under 100 minutes, four figures at most. */
const LONGEST_COUNT = 100 * 60;

/**
 * The time left in a falling cell, as the map writes it in the cell (DESIGN.md, The Two Numbers Rule): one
 * count of seconds under 100 minutes (`760`, #552), and from there whole hours,
 * rounded (`12h`), so the number keeps to its place in the cell however slowly
 * a cell falls.
 */
export function fallTimer(seconds: number): string {
  const whole = Math.ceil(seconds);
  return whole < LONGEST_COUNT ? `${whole}` : `${Math.round(seconds / 3600)}h`;
}

/** The same time in words' company, its unit said: `760 s`, `12h`. */
export function fallSpan(seconds: number): string {
  const time = fallTimer(seconds);
  return time.endsWith('h') ? time : `${time} s`;
}

/** Seconds as a span of time, to the minute: `40 min` under an hour, else `4h 10m`, or `14h` on the hour. */
export function span(seconds: number): string {
  const minutes = wholeMinutes(seconds);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
