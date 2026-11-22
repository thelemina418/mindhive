/**
 * The pace report's checks (#55, notes-55-core-model.md: What the pace
 * report checks from now on), beside the flat-stretch check in `gaps.ts`.
 * Each returns one line per finding, printed as a `FLAG:`. Which checks
 * apply to which player is the caller's choice (`PLAYER_CHECKS` in the
 * registry).
 */
import { hoursText } from './format';
import { JUDGED_HOURS } from './gaps';
import type { PaceReport } from './run';
import type { TendingRecord } from './tendings';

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

/** One of the report's checks, over a whole run. */
export type PaceCheck = (report: Pick<PaceReport, 'reached' | 'tendings'>) => string[];

/** The checks beside the flat-stretch one, each over a whole run. */
export const CHECKS = {
  allowance: (r) => allowanceFlags(r.tendings),
  buying: (r) => buyingFlags(r.tendings),
  earlyMercury: (r) => earlyMercuryFlags(r.reached),
} as const satisfies Record<string, PaceCheck>;

/** Every finding of `checks` for a run, in the order given. */
export function paceFlags(report: Pick<PaceReport, 'reached' | 'tendings'>, checks: readonly PaceCheck[]): string[] {
  return checks.flatMap((check) => check(report));
}
