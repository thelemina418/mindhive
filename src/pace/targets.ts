/**
 * The chunks' pace targets (spec 02 to spec 07, Pace runner;
 * progression-map.md, Within an attempt and The ladder), judged on a run's
 * report. Changes of hands are counted, not judged: spec 06 retired spec 02's
 * cap, and judges flicker instead.
 */
import { shellById, type NamedShellId, type ShellId } from '../engine/engine';
import { nextBetter, jellyRate } from './farming';
import { FLICKER_MINUTES } from './flicker';
import { MAX_GAP_HOURS } from './gaps';
import { planetsMissed } from './planets';
import type { Attempt, PaceReport } from './run';

/** The first ground is taken in under this many credited minutes of an attempt. */
export const FIRST_GROUND_MINUTES = 10;

/** The first deployment and the first deposit taken come within an attempt's first session: under this many credited minutes (spec 04, Pace targets). */
export const FIRST_SESSION_MINUTES = 50;

/** Lilith falls within this band of credited hours (spec 05, Pace runner: about 3). */
export const LILITH_FALLS_HOURS = { from: 2.5, to: 3.5 } as const;

/** Each shell's first fall, in credited hours from the start (progression-map.md, The ladder: Falls at, cumulative). */
export const FALLS_AT: { readonly [S in NamedShellId]: number } = {
  lilith: 3,
  gamaliel: 7,
  samael: 12.5,
  'aarab-zaraq': 20,
  thagirion: 30,
  golachab: 43.5,
  ghagsheblah: 61.5,
  choronzon: 111.5,
  satariel: 141.5,
  ghagiel: 179.5,
  thaumiel: 224.5,
};

/** `shell`'s first fall in credited hours: a named shell's alone, as the run stops at Thaumiel's fall. */
function fallsAt(shell: ShellId): number {
  const hours = (FALLS_AT as Readonly<Partial<Record<ShellId, number>>>)[shell];
  if (hours === undefined) throw new Error(`no fall target for ${shell}`);
  return hours;
}

/** A later shell falls within this share of its time either side (spec 06, Pace runner: ±15%, proposed). Lilith keeps her band. */
export const FALL_BAND = 0.15;

/** The credited hours `shell`'s first fall is due within. */
export const fallBand = (shell: ShellId): { readonly from: number; readonly to: number } =>
  shell === 'lilith' ? LILITH_FALLS_HOURS : { from: fallsAt(shell) * (1 - FALL_BAND), to: fallsAt(shell) * (1 + FALL_BAND) };

/** Credited hours as `h:mm`, the minute rounded by `round` (down for a band's start, up for its end, so the words hold the whole band). */
const hoursMinutes = (hours: number, round: (minutes: number) => number): string => {
  const m = round(Math.round(hours * 3600) / 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

/** `shell`'s fall target in words: `2:30 to 3:30`. */
export const fallTarget = (shell: ShellId): string => {
  const { from, to } = fallBand(shell);
  return `${hoursMinutes(from, Math.floor)} to ${hoursMinutes(to, Math.ceil)}`;
};

/** Most tendings afford at most this many levels (spec 05, Guardrails: buying must not dominate tending)… */
export const AFFORD_AT_MOST = 2;
/** …at least this share of them, in each attempt. */
export const AFFORD_SHARE = 3 / 4;

/** How many of `attempt`'s tendings could afford at most `AFFORD_AT_MOST` levels, of how many. */
export const fewLevels = (attempt: Attempt): { few: number; of: number } => ({ few: attempt.afford.filter((n) => n <= AFFORD_AT_MOST).length, of: attempt.afford.length });

/** Whether too few of `attempt`'s tendings could afford at most `AFFORD_AT_MOST` levels. */
export const shop = (attempt: Attempt): boolean => {
  const { few, of } = fewLevels(attempt);
  return few < of * AFFORD_SHARE;
};

/** Credited hours as `h:mm:ss`. */
export function clock(hours: number): string {
  const s = Math.round(hours * 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/** The most changes of hands in any credited hour after the first (0 if none): reported, not judged. */
export const busiestHourAfterFirst = (report: PaceReport): number => Math.max(0, ...report.changes.slice(1));

/** Whether, after the first credited hour, any of the plain player's fort moves changed a fort's cell (spec 04, Guardrails). */
export const fortMoved = (report: PaceReport): boolean => report.fortMoves.slice(1).some((n) => n > 0);

/** The first fall of `shell` in the run, if it fell. */
export const fallOf = (report: PaceReport, shell: ShellId) => report.reached.find((m) => m.id === `${shell}-falls`);

/** Whether `shell` fell outside its band, or never fell in a run longer than it: a run that ends before the band closes has not yet missed it. */
export function fallMissed(report: PaceReport, shell: ShellId = 'lilith'): boolean {
  const fall = fallOf(report, shell);
  const band = fallBand(shell);
  if (!fall) return report.credited > band.to;
  return fall.hours < band.from || fall.hours > band.to;
}

/** The milestone `id` as attempt `index` reached it, in credited hours into the attempt. */
export const into = (report: PaceReport, index: number, id: string): number | undefined => {
  const m = report.reached.find((r) => r.id === id && r.attempt === index);
  return m && m.hours - report.attempts[index]!.from;
};

/** Each per-attempt target `attempt` (`index` in the run) missed, in words (progression-map.md, Within an attempt; spec 05's guardrail; spec 06's flicker). */
function attemptMissed(report: PaceReport, attempt: Attempt, index: number): string[] {
  const out: string[] = [];
  const length = (attempt.to - attempt.from) * 60;
  const first = into(report, index, 'first-ground');
  if (first === undefined) {
    if (length >= FIRST_GROUND_MINUTES) out.push('no ground taken');
  } else if (first * 60 >= FIRST_GROUND_MINUTES) out.push(`first ground at ${clock(first)} into it, not under ${FIRST_GROUND_MINUTES} minutes`);
  for (const [id, words, none] of [
    ['first-deployment', 'first deployment', 'no deployment'],
    ['first-deposit', 'first deposit taken', 'no deposit taken'],
  ] as const) {
    const at = into(report, index, id);
    if (at === undefined) {
      if (length >= FIRST_SESSION_MINUTES) out.push(none);
    } else if (at * 60 >= FIRST_SESSION_MINUTES) out.push(`${words} at ${clock(at)} into it, not within the first session`);
  }
  if (attempt.longest > MAX_GAP_HOURS) out.push(`a flat stretch of ${attempt.longest.toFixed(1)}h, over ${MAX_GAP_HOURS}h`);
  if (shop(attempt)) {
    const { few, of } = fewLevels(attempt);
    out.push(`${few} of ${of} tendings could afford at most ${AFFORD_AT_MOST} levels, under 3 in 4`);
  }
  const n = attempt.flicker.length;
  if (n > 0) out.push(`${n} ${n === 1 ? 'cell' : 'cells'} taken and lost back within ${FLICKER_MINUTES} credited minutes`);
  return out.map((m) => `${shellById(attempt.shell).name}: ${m}`);
}

/** Each target the run missed, in words; empty when all are met. */
export function missed(report: PaceReport): string[] {
  const out = report.attempts.flatMap((a, i) => attemptMissed(report, a, i));
  for (const shell of Object.keys(FALLS_AT) as NamedShellId[]) {
    if (!fallMissed(report, shell)) continue;
    const fall = fallOf(report, shell);
    const name = shellById(shell).name;
    out.push(fall ? `${name} fell at ${clock(fall.hours)}, not within ${fall.target}` : `${name} never fell`);
  }
  for (const rung of report.farming) {
    if (nextBetter(rung)) continue;
    const next = shellById(rung.next).name;
    const retaken = shellById(rung.retaken).name;
    out.push(rung.taken === null ? `${next} didn’t fall within the run, so it can’t beat retaking ${retaken}` : `retaking ${retaken} yields ${jellyRate(rung.retake).toFixed(2)} jelly an hour, ${next} ${jellyRate(rung.taken).toFixed(2)}`);
  }
  if (report.honeyZero) out.push('honey per second fell to 0');
  if (report.tendingChanged) out.push('tending changed the game');
  if (report.credited > 1 && !fortMoved(report)) out.push('no fort move changed the fort’s cell after the first hour');
  out.push(...planetsMissed(report));
  return out;
}
