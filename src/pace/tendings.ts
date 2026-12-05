/**
 * What the pace runner records of each tending, for the report's checks
 * (`checks.ts`). Kept apart from the checks so the runner, which records,
 * and the checks, which read a whole report, do not import each other.
 */
import { allowedPlanets, hiveRates, levelsOf, planetAllowance, type GameState } from '../engine/engine';

/** The element levels held, summed. */
const elementLevelsOf = (s: GameState): number => Object.values(s.elements).reduce((sum, n) => sum + (n ?? 0), 0);

/** What the checks read from one tending. */
export interface TendingRecord {
  /** Credited hours at the tending. */
  readonly hours: number;
  /** Open cells in the hive, the Heart not counted. */
  readonly openCells: number;
  /** The glyph allowance summed over planets (sigils not counted). */
  readonly glyphAllowance: number;
  /** Zodiac levels bought in the tending: element levels and sign levels. */
  readonly levelsBought: number;
  /** How many planets have been unsealed, as of the end of the tending. */
  readonly unsealedCount: number;
  /** The swarm count, as of the end of the tending. */
  readonly swarms: number;
  /** The honey/s the layout makes in focus as the tending leaves it, the Queen multiplier included. */
  readonly honeyRate: number;
}

/** The record of one tending, from the state before the player tended and the state after. */
export function tendingRecord(before: GameState, after: GameState): TendingRecord {
  return {
    hours: after.credited / 3600,
    openCells: Object.values(after.hive.cells).filter((c) => c.kind === 'open').length,
    glyphAllowance: allowedPlanets(after).reduce((sum, p) => sum + planetAllowance(after, p), 0),
    levelsBought: levelsOf(after.zodiac) - levelsOf(before.zodiac) + elementLevelsOf(after) - elementLevelsOf(before),
    unsealedCount: after.unsealed.length,
    swarms: after.swarms,
    honeyRate: hiveRates(after, 'focus').honey.toNumber(),
  };
}

/** The credited hours of each swarm, in order, from the swarm count each tending ended with. `tendings` must be in order. */
export function swarmHours(tendings: readonly TendingRecord[]): number[] {
  return tendings.flatMap((t, i) => Array<number>(Math.max(0, t.swarms - (tendings[i - 1]?.swarms ?? 0))).fill(t.hours));
}
