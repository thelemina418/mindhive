/**
 * The progress facts several tables test (#157): whether the first swarm has
 * happened and whether a Stone has been made. Live reads of the state, so a
 * table that must never flicker latches them itself. Whether Spirit forms in
 * the hive is `spiritFormsIn`, beside `hiveRates` in `routing`. Pure.
 */
import type { GameState } from './state';

/** Whether the hive has swarmed at least once: reads the swarm count. */
export const hasSwarmed = (state: Pick<GameState, 'swarms'>): boolean => state.swarms >= 1;

/** Whether at least one Stone has been made: reads Stones made, a missing count as none. */
export const stoneMade = (state: { readonly stonesMade?: number }): boolean => (state.stonesMade ?? 0) >= 1;
