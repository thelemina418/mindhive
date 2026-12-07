/**
 * Blessings (spec 07, The blessings): each planet's hive-wide effect, always
 * on, `1 + blessings[planet] × level`. Derived from planet time through
 * `planetLevel`, never stored, so tending, the bivouac and an open tab change
 * none. Every rate `play` reads and every readout showing it reads these, so
 * readouts equal play. Pure.
 */
import { planetLevel } from './levels';
import type { Planet } from './planets';
import { TUNING } from './tuning';
import type { GameState } from './state';

/** The rate each planet's blessing acts on, as its Inspector line names it. */
export const BLESSING_EFFECT: Record<Planet, string> = {
  Sun: 'harvest',
  Moon: 'breathers',
  Mercury: 'expansion',
  Venus: 'deposits',
  Mars: 'strike',
  Jupiter: 'hatching',
  Saturn: 'holding',
};

/** `planet`'s blessing now: `1 + blessings[planet] × level`. */
export const blessing = (state: Pick<GameState, 'planetTime'>, planet: Planet): number => 1 + TUNING.blessings[planet] * planetLevel(state.planetTime[planet] ?? 0, planet);

/** The breather's rate now: the hive plays × `TUNING.breather`, × ☽'s blessing. */
export const breatherRate = (state: Pick<GameState, 'planetTime'>): number => TUNING.breather * blessing(state, 'Moon');

/** What the blessings make of the honey workers make: ☉'s on every cell, ♀'s on a deposit's (yield ×4 and ×8). */
export interface Harvesting {
  readonly harvest: number;
  readonly deposits: number;
}

/** The blessings on the harvest now. */
export const harvesting = (state: Pick<GameState, 'planetTime'>): Harvesting => ({ harvest: blessing(state, 'Sun'), deposits: blessing(state, 'Venus') });
