/**
 * The chunks' pace targets (spec 02 to spec 07, Pace runner;
 * progression-map.md, Within an attempt and The ladder), judged on a run's
 * report. Changes of hands are counted, not judged: spec 06 retired spec 02's
 * cap, and judges flicker instead.
 */
import { LAST_NAMED, PROPYLAIA_PLACE, shellAt, shellById, type NamedShellId, type ShellId } from '../engine/engine';
import { earlyMissed, FIRST_LEVEL_MINUTES } from './early';
import { nextBetter, jellyRate } from './farming';
import { FLICKER_MINUTES } from './flicker';
import { MAX_GAP_HOURS } from './gaps';
import { planetsMissed } from './planets';
import type { Attempt, PaceReport } from './run';

/** The first ground is taken in under this many credited minutes of an attempt. */
export const FIRST_GROUND_MINUTES = 10;

/** The first deployment and the first deposit taken come within an attempt's first session: under this many credited minutes (spec 04, Pace targets). */
export const FIRST_SESSION_MINUTES = 50;

/** Propylaia falls within this band of credited hours: about 1, within the first session or two (spec 06, Propylaia, the threshold; #305). */
export const PROPYLAIA_FALLS_HOURS = { from: 40 / 60, to: 100 / 60 } as const;

/** Lilith falls within this band of credited hours: her own about 3 (spec 05, Pace runner), from Propylaia's fall about 1 hour in (#305). */
export const LILITH_FALLS_HOURS = { from: 3.5, to: 4.5 } as const;

/** Each shell's first fall, in credited hours from the start (progression-map.md, The ladder: Falls at, cumulative). */
export const FALLS_AT: { readonly [S in NamedShellId]: number } = {
  propylaia: 1,
  lilith: 4,
  gamaliel: 8,
  samael: 13.5,
  'aarab-zaraq': 21,
  thagirion: 31,
  golachab: 44.5,
  ghagsheblah: 62.5,
  choronzon: 112.5,
  satariel: 142.5,
  ghagiel: 180.5,
  thaumiel: 225.5,
};

/** `shell`'s first fall in credited hours: a named shell's alone, as the run stops at Thaumiel's fall. */
function fallsAt(shell: ShellId): number {
  const hours = (FALLS_AT as Readonly<Partial<Record<ShellId, number>>>)[shell];
  if (hours === undefined) throw new Error(`no fall target for ${shell}`);
  return hours;
}

/** A later shell falls within this share of its time either side (spec 06, Pace runner: ±15%, proposed). Propylaia and Lilith keep their bands. */
export const FALL_BAND = 0.15;

/** The credited hours `shell`'s first fall is due within. */
export const fallBand = (shell: ShellId): { readonly from: number; readonly to: number } =>
  shell === 'propylaia' ? PROPYLAIA_FALLS_HOURS : shell === 'lilith' ? LILITH_FALLS_HOURS : { from: fallsAt(shell) * (1 - FALL_BAND), to: fallsAt(shell) * (1 + FALL_BAND) };

/** Credited hours as `h:mm`, the minute rounded by `round` (down for a band's start, up for its end, so the words hold the whole band). */
const hoursMinutes = (hours: number, round: (minutes: number) => number): string => {
  const m = round(Math.round(hours * 3600) / 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

/** The ladder's trend: each shell's own time about this many times the last's (progression-map.md, The ladder). */
export const TREND = 1.35;

/** A numbered shell's own time against the shell before's, as a band of ratios: `TREND` ±`FALL_BAND` (spec 08, Pace targets). */
export const RATIO_BAND = { from: TREND * (1 - FALL_BAND), to: TREND * (1 + FALL_BAND) } as const;

const isNamed = (shell: ShellId): boolean => shellById(shell).place <= LAST_NAMED;

/** `1.15× to 1.55×`. */
export const ratioWords = `${RATIO_BAND.from.toFixed(2)}× to ${RATIO_BAND.to.toFixed(2)}×`;

/** `shell`'s fall target in words: `2:30 to 3:30`, or for a numbered shell its ratio to the shell before's own time. */
export const fallTarget = (shell: ShellId): string => {
  if (!isNamed(shell)) return `its own ${ratioWords} ${before(shell).name}’s`;
  const { from, to } = fallBand(shell);
  return `${hoursMinutes(from, Math.floor)} to ${hoursMinutes(to, Math.ceil)}`;
};

/** The shell before `shell` on the ladder. */
export const before = (shell: ShellId) => shellAt(shellById(shell).place - 1);

/** `shell`'s name as prose writes it, with a typographic apostrophe: `Gha’agsheblah`. */
export const prose = (shell: ShellId): string => shellById(shell).name.replace("'", '’');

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

/** The credited hours `shell` took, from the fall of the shell before it (from 0 for Propylaia); undefined if it, or the one before, hasn't fallen. */
export function ownTime(report: PaceReport, shell: ShellId): number | undefined {
  const fall = fallOf(report, shell);
  if (!fall) return undefined;
  if (shellById(shell).place === PROPYLAIA_PLACE) return fall.hours;
  const previous = fallOf(report, before(shell).id);
  return previous && fall.hours - previous.hours;
}

/** A numbered shell's own time over the shell before's; undefined until both have fallen. */
export function ratioOf(report: PaceReport, shell: ShellId): number | undefined {
  const own = ownTime(report, shell);
  const last = ownTime(report, before(shell).id);
  return own === undefined || last === undefined ? undefined : own / last;
}

/** Whether numbered `shell`'s own time is outside `RATIO_BAND` of the shell before's, or it never fell though the band has closed. Not judged while the shell before hasn't fallen. */
function ratioMissed(report: PaceReport, shell: ShellId): boolean {
  const ratio = ratioOf(report, shell);
  if (ratio !== undefined) return ratio < RATIO_BAND.from || ratio > RATIO_BAND.to;
  const last = ownTime(report, before(shell).id);
  if (fallOf(report, shell) || last === undefined) return false;
  return report.credited > fallOf(report, before(shell).id)!.hours + last * RATIO_BAND.to;
}

/** Whether `shell` fell outside its band (a numbered shell: its ratio's), or never fell in a run longer than it: a run that ends before the band closes has not yet missed it. */
export function fallMissed(report: PaceReport, shell: ShellId = 'lilith'): boolean {
  if (!isNamed(shell)) return ratioMissed(report, shell);
  const fall = fallOf(report, shell);
  const band = fallBand(shell);
  if (!fall) return report.credited > band.to;
  return fall.hours < band.from || fall.hours > band.to;
}

/** The supernal shells, whose own times the burst judges (spec 08, Settled: crossing the Abyss pays a burst). */
export const SUPERNAL: readonly NamedShellId[] = ['satariel', 'ghagiel', 'thaumiel'];

/** The shell whose own time the burst's trend runs from. */
export const TREND_FROM: NamedShellId = 'ghagsheblah';

/** One supernal shell in the burst: its own time (undefined while not fallen), the trend's, and whether it missed being under it. */
export interface Burst {
  readonly shell: NamedShellId;
  readonly own: number | undefined;
  readonly trend: number;
  readonly missed: boolean;
}

/**
 * The burst: each supernal shell's own time against the `TREND` trend from
 * Gha'agsheblah's own time (`TREND` to the power of the places between them).
 * One not yet fallen misses once the run is past its trend from the fall
 * before it. Empty until Gha'agsheblah has fallen.
 */
export function burst(report: PaceReport): Burst[] {
  const base = ownTime(report, TREND_FROM);
  if (base === undefined) return [];
  return SUPERNAL.map((shell) => {
    const trend = base * TREND ** (shellById(shell).place - shellById(TREND_FROM).place);
    const own = ownTime(report, shell);
    const previous = fallOf(report, before(shell).id);
    const missed = own === undefined ? !fallOf(report, shell) && previous !== undefined && report.credited - previous.hours > trend : own >= trend;
    return { shell, own, trend, missed };
  });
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
  if (earlyMissed(attempt.early)) out.push(`${attempt.early!.honey} honey ${FIRST_LEVEL_MINUTES} minutes into it, short of the cheapest level’s ${attempt.early!.price}`);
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
  const numbered = shellAt(LAST_NAMED + 1);
  if (fallMissed(report, numbered.id)) {
    const ratio = ratioOf(report, numbered.id);
    out.push(ratio === undefined ? `${numbered.name} never fell` : `${numbered.name}’s own time was ${ratio.toFixed(2)}× ${before(numbered.id).name}’s, not ${ratioWords}`);
  }
  for (const b of burst(report).filter((x) => x.missed)) {
    const name = shellById(b.shell).name;
    const trend = `the ${TREND}× trend from ${prose(TREND_FROM)}’s (${clock(b.trend)})`;
    out.push(b.own === undefined ? `${name}’s own time over ${trend}: it never fell` : `${name}’s own time ${clock(b.own)}, not under ${trend}`);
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
