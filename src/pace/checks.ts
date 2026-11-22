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
 * `MAX_LEVELS_BOUGHT` sign levels, except the tending after a planet is
 * unsealed, when its two signs open at level 0. `tendings` must be in order.
 */
export function buyingFlags(tendings: readonly TendingRecord[]): string[] {
  return tendings
    .filter((t, i) => {
      const unsealedSince = t.unsealedCount > (tendings[i - 1]?.unsealedCount ?? 0);
      return t.hours > BUYING_FROM_HOURS && t.levelsBought > MAX_LEVELS_BOUGHT && !unsealedSince;
    })
    .map((t) => `${t.levelsBought} sign levels bought in the tending at ${hoursText(t.hours)}`);
}

/** ☿ unsealed before `EARLIEST_MERCURY_HOURS`: the targets arriving early, for the searching player. */
export function earlyMercuryFlags(reached: readonly { id: string; hours: number }[]): string[] {
  const mercury = reached.find((m) => m.id === 'unseal-mercury');
  if (!mercury || mercury.hours >= EARLIEST_MERCURY_HOURS) return [];
  return [`☿ unsealed at ${hoursText(mercury.hours)}, before ${EARLIEST_MERCURY_HOURS}h`];
}

/** The gap the map sets between swarms, after the first (06-albedo.md, Pace targets). */
export const SWARM_INTERVAL_HOURS = { min: 4, max: 8 } as const;

/** Each gap between consecutive swarms outside `SWARM_INTERVAL_HOURS`; the first swarm's hour is the First swarm milestone's. */
export function swarmIntervalFlags(tendings: readonly TendingRecord[]): string[] {
  const { min, max } = SWARM_INTERVAL_HOURS;
  return swarmHours(tendings).flatMap((hours, i, all) => {
    const gap = hours - (all[i - 1] ?? hours);
    if (i === 0 || (gap >= min && gap <= max)) return [];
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

/** One of the report's checks, over a whole run. */
export type PaceCheck = (report: Pick<PaceReport, 'reached' | 'tendings'>) => string[];

/** The checks beside the flat-stretch one, each over a whole run. */
export const CHECKS = {
  allowance: (r) => allowanceFlags(r.tendings),
  buying: (r) => buyingFlags(r.tendings),
  earlyMercury: (r) => earlyMercuryFlags(r.reached),
  swarmInterval: (r) => swarmIntervalFlags(r.tendings),
  worthwhileSwarm: (r) => worthwhileSwarmFlags(r.tendings),
} as const satisfies Record<string, PaceCheck>;

/** Every finding of `checks` for a run, in the order given. */
export function paceFlags(report: Pick<PaceReport, 'reached' | 'tendings'>, checks: readonly PaceCheck[]): string[] {
  return checks.flatMap((check) => check(report));
}
