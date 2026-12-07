/**
 * Blessings (spec 07, The blessings): each planet's hive-wide effect, always
 * on, `1 + blessings[planet] × level`. Derived from planet time through
 * `planetLevel`, never stored, so tending, the bivouac and an open tab change
 * none. Each rate also carries the achievements held on it (spec 08,
 * `rateFactor`). Every rate `play` reads and every readout showing it reads
 * these, so readouts equal play. Pure.
 */
import { achievementFactor, type DeedsOf, type Rate } from './achievements';
import { levelOf } from './levels';
import type { Planet } from './planets';
import { TUNING } from './tuning';
import type { GameState } from './state';

/** The rate each planet's blessing acts on, as its Inspector line names it. */
export const BLESSING_EFFECT: Readonly<Record<Planet, Rate>> = {
  Sun: 'harvest',
  Moon: 'breathers',
  Mercury: 'expansion',
  Venus: 'deposits',
  Mars: 'strike',
  Jupiter: 'hatching',
  Saturn: 'holding',
};

/** `planet`'s blessing now: `1 + blessings[planet] × level`. */
export const blessing = (state: Pick<GameState, 'planetTime'>, planet: Planet): number => 1 + TUNING.blessings[planet] * levelOf(state, planet);

/** What the state the rates are read from holds: planet time, the defeats and the built save's deeds. */
export type Blessed = Pick<GameState, 'planetTime'> & DeedsOf;

/** What `planet`'s rate is multiplied by now: its blessing × the achievements held on that rate (spec 08). */
export const rateFactor = (state: Blessed, planet: Planet): number => blessing(state, planet) * achievementFactor(state, BLESSING_EFFECT[planet]);

/** The breather's rate now: the hive plays × `TUNING.breather`, × ☽'s blessing and Corona's. */
export const breatherRate = (state: Blessed): number => TUNING.breather * rateFactor(state, 'Moon');

/** What the blessings make of the honey workers make: ☉'s on every cell, ♀'s on a deposit's (yield ×4 and ×8). */
export interface Harvesting {
  readonly harvest: number;
  readonly deposits: number;
}

/** The blessings on the harvest now, and the achievements held on it (Iterum's). */
export const harvesting = (state: Blessed): Harvesting => ({ harvest: rateFactor(state, 'Sun'), deposits: rateFactor(state, 'Venus') });
