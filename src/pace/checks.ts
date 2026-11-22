/**
 * The pace report's checks (#55, notes-55-core-model.md: What the pace
 * report checks from now on), beside the flat-stretch check in `gaps.ts`.
 * Each returns one line per finding, printed as a `FLAG:`.
 */
import { allowedPlanets, planetAllowance, type GameState } from '../engine/engine';
import type { PlayerId } from './args';
import { JUDGED_HOURS } from './gaps';
import type { PaceReport } from './run';

/** What the checks read from one tending. */
export interface TendingRecord {
  /** Credited hours at the tending. */
  readonly hours: number;
  /** Open cells in the hive, the Heart not counted. */
  readonly openCells: number;
  /** The glyph allowance summed over planets (sigils not counted). */
  readonly glyphAllowance: number;
  /** Sign levels bought in the tending. */
  readonly levelsBought: number;
  /** Planets unsealed by the tending. */
  readonly unsealed: number;
}

const levels = (s: GameState): number => Object.values(s.zodiac).reduce((sum: number, n) => sum + (n ?? 0), 0);

/** The record of one tending, from the state before the player tended and the state after. */
export function tendingRecord(before: GameState, after: GameState): TendingRecord {
  return {
    hours: after.credited / 3600,
    openCells: Object.values(after.hive.cells).filter((c) => c.kind === 'open').length,
    glyphAllowance: allowedPlanets(after).reduce((sum, p) => sum + planetAllowance(after, p), 0),
    levelsBought: levels(after) - levels(before),
    unsealed: after.unsealed.length,
  };
}

/** How far glyph allowance may stand from open cells, either way, through `JUDGED_HOURS`. */
export const MAX_ALLOWANCE_GAP = 3;
/** The most sign levels one tending may buy after `BUYING_FROM_HOURS`, but for the tending after an unsealing. */
export const MAX_LEVELS_BOUGHT = 5;
export const BUYING_FROM_HOURS = 2;
/** The searching player must not unseal ☿ before this. */
export const EARLIEST_MERCURY_HOURS = 3;

const h = (hours: number) => `${hours.toFixed(1)}h`;

/** Each tending through `JUDGED_HOURS` where glyph allowance and open cells are more than `MAX_ALLOWANCE_GAP` apart. */
export function allowanceFlags(tendings: readonly TendingRecord[]): string[] {
  return tendings
    .filter((t) => t.hours <= JUDGED_HOURS && Math.abs(t.glyphAllowance - t.openCells) > MAX_ALLOWANCE_GAP)
    .map((t) => `glyph allowance ${t.glyphAllowance} against ${t.openCells} open cells at ${h(t.hours)}`);
}

/**
 * Each tending after `BUYING_FROM_HOURS` that buys more than
 * `MAX_LEVELS_BOUGHT` sign levels, except the tending after a planet is
 * unsealed, when its two signs open at level 0. `tendings` must be in order.
 */
export function buyingFlags(tendings: readonly TendingRecord[]): string[] {
  return tendings
    .filter((t, i) => {
      const unsealedSince = t.unsealed > (tendings[i - 1]?.unsealed ?? 0);
      return t.hours > BUYING_FROM_HOURS && t.levelsBought > MAX_LEVELS_BOUGHT && !unsealedSince;
    })
    .map((t) => `${t.levelsBought} sign levels bought in the tending at ${h(t.hours)}`);
}

/** ☿ unsealed before `EARLIEST_MERCURY_HOURS` by the searching player: the targets arriving early for a player who searches. */
export function earlyMercuryFlags(reached: readonly { id: string; hours: number }[], player: PlayerId): string[] {
  const mercury = reached.find((m) => m.id === 'unseal-mercury');
  if (player !== 'searching' || !mercury || mercury.hours >= EARLIEST_MERCURY_HOURS) return [];
  return [`☿ unsealed at ${h(mercury.hours)}, before ${EARLIEST_MERCURY_HOURS}h, by the searching player`];
}

/** Every finding of the checks beside the flat-stretch one, for `player`'s run: allowance, then buying, then early ☿. */
export function paceFlags(report: Pick<PaceReport, 'reached' | 'tendings'>, player: PlayerId): string[] {
  return [...allowanceFlags(report.tendings), ...buyingFlags(report.tendings), ...earlyMercuryFlags(report.reached, player)];
}
