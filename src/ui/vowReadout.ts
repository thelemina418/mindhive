/** The vows' readouts as text (spec 17, #194), shared by the vow row and the Inspector. Pure. */
import { TUNING, vowDef, type GameState, type VowId } from '../engine/engine';

/** A vow's row readout, `Weight · ×1.5`, ` · fulfilled` added once it is. */
export const vowReadout = (state: GameState, id: VowId): string =>
  `${id} · ×${TUNING.vows[id].jelly}${state.vows.fulfilled.includes(id) ? ' · fulfilled' : ''}`;

/**
 * The Inspector's readout for vow `id`: its name and royal jelly multiplier,
 * whether the hive is bound by it, its hardship, and its fulfilled reward
 * (marked as acting once fulfilled).
 */
export function inspectVow(id: VowId, state: GameState): string[] {
  const { hardship, reward } = vowDef(id);
  const { taken, fulfilled } = state.vows;
  return [
    `${id} · royal jelly ×${TUNING.vows[id].jelly}${taken.includes(id) ? ' · taken' : ''}`,
    `Hardship: ${hardship}`,
    `${fulfilled.includes(id) ? 'Fulfilled, acting from each new hive' : 'Fulfilled once a hive bound by it conquers every cell it maps'}`,
    `Fulfilled reward: ${reward}`,
  ];
}
