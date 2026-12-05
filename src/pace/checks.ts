/**
 * The pace report's checks (#55, notes-55-core-model.md: What the pace
 * report checks from now on), beside the flat-stretch check in `gaps.ts`.
 * Each returns one line per finding, printed as a `FLAG:`. Which checks
 * apply to which player is the caller's choice (`PLAYER_CHECKS` in the
 * registry).
 */
import { hoursText } from './format';
import type { PaceReport } from './run';
import { swarmHours, type TendingRecord } from './tendings';
import { MAX_GAP_HOURS, stretches, type Point } from './gaps';

/**
 * The credited hours the allowance check judges: the first hive. The first
 * swarm is due at 8–10h, and after it cells outrun allowance by design
 * (notes-55-core-model.md).
 */
export const JUDGED_HOURS = 10;
/** How far glyph allowance may stand from open cells, either way, through `JUDGED_HOURS`. */
export const MAX_ALLOWANCE_GAP = 3;
/** The most sign levels one tending may buy after `BUYING_FROM_HOURS`, but for the tending after an unsealing. */
export const MAX_LEVELS_BOUGHT = 5;
export const BUYING_FROM_HOURS = 2;
/** ☿ must not be unsealed before this by a player the check applies to. */
export const EARLIEST_MERCURY_HOURS = 3;

/** Each tending through `JUDGED_HOURS` where glyph allowance and open cells are more than `MAX_ALLOWANCE_GAP` apart. */
export function allowanceFlags(tendings: readonly TendingRecord[]): string[] {
  return tendings
    .filter((t) => t.hours <= JUDGED_HOURS && Math.abs(t.glyphAllowance - t.openCells) > MAX_ALLOWANCE_GAP)
    .map((t) => `glyph allowance ${t.glyphAllowance} against ${t.openCells} open cells at ${hoursText(t.hours)}`);
}

/**
 * Each tending after `BUYING_FROM_HOURS` that buys more than
 * `MAX_LEVELS_BOUGHT` zodiac levels (element and sign), except the tending after a planet is
 * unsealed, when its two signs open at level 0. `tendings` must be in order.
 */
export function buyingFlags(tendings: readonly TendingRecord[]): string[] {
  return tendings
    .filter((t, i) => {
      const unsealedSince = t.unsealedCount > (tendings[i - 1]?.unsealedCount ?? 0);
      return t.hours > BUYING_FROM_HOURS && t.levelsBought > MAX_LEVELS_BOUGHT && !unsealedSince;
    })
    .map((t) => `${t.levelsBought} zodiac levels bought in the tending at ${hoursText(t.hours)}`);
}

/** ☿ unsealed before `EARLIEST_MERCURY_HOURS`: the targets arriving early, for the searching player. */
export function earlyMercuryFlags(reached: readonly { id: string; hours: number }[]): string[] {
  const mercury = reached.find((m) => m.id === 'unseal-mercury');
  if (!mercury || mercury.hours >= EARLIEST_MERCURY_HOURS) return [];
  return [`☿ unsealed at ${hoursText(mercury.hours)}, before ${EARLIEST_MERCURY_HOURS}h`];
}

/** The gap the map sets between swarms, after the first (06-albedo.md, Pace targets). */
export const SWARM_INTERVAL_HOURS = { min: 4, max: 8 } as const;

/**
 * Each gap between consecutive swarms outside `SWARM_INTERVAL_HOURS`; the
 * first swarm's hour is the First swarm milestone's. Only Albedo hives are
 * held to it (spec 07: swarms may lengthen in Citrinitas): a hive founded
 * from `citrinitas` on, the hour ♄ was unsealed, is not judged.
 */
export function swarmIntervalFlags(tendings: readonly TendingRecord[], citrinitas = Infinity): string[] {
  const { min, max } = SWARM_INTERVAL_HOURS;
  return swarmHours(tendings).flatMap((hours, i, all) => {
    const founded = all[i - 1] ?? hours;
    const gap = hours - founded;
    if (i === 0 || founded >= citrinitas || (gap >= min && gap <= max)) return [];
    return [`swarm ${i + 1} at ${hoursText(hours)}, ${hoursText(gap)} after swarm ${i}, outside ${min}–${max}h`];
  });
}

/**
 * The first swarm is worthwhile (#60, Pace runner) when the second hive
 * reaches the first hive's peak honey/s in at most half the credited time the
 * first hive took (founded at 0h, swarmed at the First swarm). Rates are each
 * tending's as it leaves the layout; the tending that swarms counts toward the
 * second hive. Flags otherwise, and says nothing before the first swarm.
 */
export function worthwhileSwarmFlags(tendings: readonly TendingRecord[]): string[] {
  const first = swarmHours(tendings)[0];
  if (first === undefined) return [];
  const peak = Math.max(...tendings.filter((t) => t.swarms === 0).map((t) => t.honeyRate));
  const shown = `${Number(peak.toPrecision(3))} honey/s`;
  const reached = tendings.find((t) => t.swarms === 1 && t.honeyRate >= peak);
  if (!reached) return [`second hive never reached the first hive’s peak ${shown}`];
  const took = reached.hours - first;
  if (took <= first / 2) return [];
  return [`second hive reached the first hive’s peak ${shown} ${hoursText(took)} after the first swarm, more than half the first hive’s ${hoursText(first)}`];
}

/**
 * The longest stretch a Citrinitas hive may go without a new milestone (spec
 * 07, Pace targets): the pacing law's threshold, `MAX_GAP_HOURS` (#33).
 */
export const CITRINITAS_GAP_HOURS = MAX_GAP_HOURS;

/** The credited hour a milestone was first reached, Infinity when never. */
const hourOf = (reached: readonly { id: string; hours: number }[], id: string): number => reached.find((m) => m.id === id)?.hours ?? Infinity;

/** The hour Citrinitas begins: ♄ unsealed. */
export const citrinitasFrom = (reached: readonly { id: string; hours: number }[]): number => hourOf(reached, 'unseal-saturn');

/**
 * Each stretch of more than `CITRINITAS_GAP_HOURS` with no new milestone, per
 * hive (`stretches`), from the founding of the first hive founded in
 * Citrinitas, the first swarm once ♄ is unsealed, to the Abyss crossed. The
 * hive ♄ fell in is Albedo's, judged by `swarmIntervalFlags` (#44). A
 * recurring milestone counts in each hive it is recorded in (#34). A stretch
 * from the crossing on is spec 08's, and not judged. The run's end is its
 * last tending, which the runner makes once the hours are played.
 */
export function citrinitasGapFlags(reached: readonly (Point & { id: string })[], tendings: readonly TendingRecord[]): string[] {
  const unsealed = citrinitasFrom(reached);
  const end = tendings[tendings.length - 1]?.hours;
  const from = swarmHours(tendings).find((hours) => hours >= unsealed);
  if (from === undefined || end === undefined) return [];
  const crossed = hourOf(reached, 'abyss-crossed');
  return stretches(reached, end, swarmHours(tendings))
    .filter((g) => g.from.hours >= from && g.from.hours < crossed && g.to.hours - g.from.hours > CITRINITAS_GAP_HOURS)
    .map(
      (g) =>
        `${hoursText(g.to.hours - g.from.hours)} with no new milestone in Citrinitas (${g.from.label} ${hoursText(g.from.hours)} → ${g.to.label} ${hoursText(g.to.hours)})`,
    );
}

/** The longest stretch a Rubedo hive may go without a new milestone, from the crossing to the Stone (spec 08, Pace runner). */
export const RUBEDO_GAP_HOURS = 2;

/**
 * Each stretch of more than `RUBEDO_GAP_HOURS` with no new milestone, per
 * hive (`stretches`), from the Abyss crossed to The Stone is made, or the
 * end of the run while it is not: the hive the Abyss fell in from the
 * crossing, then every hive founded in Rubedo. Multiplicatio, from the Stone
 * on, is not judged: its Stones lengthen by design, and the report shows
 * each Stone's hours instead (#62).
 */
export function rubedoGapFlags(reached: readonly (Point & { id: string })[], tendings: readonly TendingRecord[]): string[] {
  const crossed = hourOf(reached, 'abyss-crossed');
  const end = tendings[tendings.length - 1]?.hours;
  if (crossed === Infinity || end === undefined) return [];
  const stone = hourOf(reached, 'the-stone-is-made');
  return stretches(reached, end, swarmHours(tendings))
    .filter((g) => g.from.hours >= crossed && g.from.hours < stone && g.to.hours - g.from.hours > RUBEDO_GAP_HOURS)
    .map(
      (g) =>
        `${hoursText(g.to.hours - g.from.hours)} with no new milestone in Rubedo (${g.from.label} ${hoursText(g.from.hours)} → ${g.to.label} ${hoursText(g.to.hours)})`,
    );
}

/** One of the report's checks, over a whole run. */
export type PaceCheck = (report: Pick<PaceReport, 'reached' | 'tendings'>) => string[];

/** The checks beside the flat-stretch one, each over a whole run. */
export const CHECKS = {
  allowance: (r) => allowanceFlags(r.tendings),
  buying: (r) => buyingFlags(r.tendings),
  earlyMercury: (r) => earlyMercuryFlags(r.reached),
  swarmInterval: (r) => swarmIntervalFlags(r.tendings, citrinitasFrom(r.reached)),
  citrinitasGap: (r) => citrinitasGapFlags(r.reached, r.tendings),
  rubedoGap: (r) => rubedoGapFlags(r.reached, r.tendings),
  worthwhileSwarm: (r) => worthwhileSwarmFlags(r.tendings),
} as const satisfies Record<string, PaceCheck>;

/** Every finding of `checks` for a run, in the order given. */
export function paceFlags(report: Pick<PaceReport, 'reached' | 'tendings'>, checks: readonly PaceCheck[]): string[] {
  return checks.flatMap((check) => check(report));
}
