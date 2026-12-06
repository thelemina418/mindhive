/**
 * The chunks' pace targets (spec 02 and spec 04, Pace runner;
 * progression-map.md, Within an attempt), judged on a run's report.
 */
import type { PaceReport } from './run';

/** The first ground is taken in under this many credited minutes. */
export const FIRST_GROUND_MINUTES = 10;
/** After the first credited hour, ground changes hands at most this many times an hour, so a stall is a calm line. */
export const MAX_CHANGES_PER_HOUR = 5;

/** The first deployment and the first deposit taken come within the first session: under this many credited minutes (spec 04, Pace targets). */
export const FIRST_SESSION_MINUTES = 50;

/** Credited hours as `h:mm:ss`. */
export function clock(hours: number): string {
  const s = Math.round(hours * 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/** The most changes of hands in any credited hour after the first (0 if none). */
export const busiestHourAfterFirst = (report: PaceReport): number => Math.max(0, ...report.changes.slice(1));

/** Whether, after the first credited hour, any of the plain player's fort moves changed a fort's cell (spec 04, Guardrails). */
export const fortMoved = (report: PaceReport): boolean => report.fortMoves.slice(1).some((n) => n > 0);

/** Each target the run missed, in words; empty when all are met. */
export function missed(report: PaceReport): string[] {
  const out: string[] = [];
  const first = report.reached.find((m) => m.id === 'first-ground');
  if (!first) out.push('no ground taken');
  else if (first.hours * 60 >= FIRST_GROUND_MINUTES) out.push(`first ground at ${clock(first.hours)}, not under ${FIRST_GROUND_MINUTES} minutes`);
  for (const [id, words, none] of [
    ['first-deployment', 'first deployment', 'no deployment'],
    ['first-deposit', 'first deposit taken', 'no deposit taken'],
  ] as const) {
    const at = report.reached.find((m) => m.id === id);
    if (!at) out.push(none);
    else if (at.hours * 60 >= FIRST_SESSION_MINUTES) out.push(`${words} at ${clock(at.hours)}, not within the first session`);
  }
  const busiest = busiestHourAfterFirst(report);
  if (busiest > MAX_CHANGES_PER_HOUR) out.push(`ground changed hands ${busiest} times in a credited hour after the first, over ${MAX_CHANGES_PER_HOUR}`);
  if (report.honeyZero) out.push('honey per second fell to 0');
  if (report.tendingChanged) out.push('tending changed the game');
  if (report.credited > 1 && !fortMoved(report)) out.push('no fort move changed the fort’s cell after the first hour');
  return out;
}
