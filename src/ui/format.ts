import { wholeMinutes } from '../engine/engine';

/** Seconds as whole minutes, rounded: the engine's, so the UI and the return report round alike. */
export { wholeMinutes };

/** The clock as `M:SS`, rounded up to the whole second (a count-up passes whole seconds already); minutes run past 60. */
export function timer(seconds: number): string {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The time from which a falling cell's number is no longer in seconds: three figures at most (#558). */
const COUNTED = 1000;

/**
 * The time left in a falling cell, as the map writes it in the cell (DESIGN.md, The Two Numbers Rule):
 * three characters at most, so it keeps inside the rings however slowly a cell
 * falls. Seconds under 1000 (`760`), then minutes (`40m`), rounded up, then from
 * an hour whole hours, rounded (`1h`).
 */
export function fallTimer(seconds: number): string {
  const whole = Math.ceil(seconds);
  if (whole < COUNTED) return `${whole}`;
  const minutes = Math.ceil(seconds / 60);
  return minutes < 60 ? `${minutes}m` : `${Math.round(seconds / 3600)}h`;
}

/** The same time in words' company, its unit said: `760 s`, `40m`, `12h`. */
export function fallSpan(seconds: number): string {
  const time = fallTimer(seconds);
  return /\d$/.test(time) ? `${time} s` : time;
}

/** Seconds as a span of time, to the minute: `40 min` under an hour, else `4h 10m`, or `14h` on the hour. */
export function span(seconds: number): string {
  const minutes = wholeMinutes(seconds);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
