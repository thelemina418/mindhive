/**
 * Drawing the beeline by a drag (spec 04, The beeline): a drag from the
 * hive's ground across the shell's cells draws an exact one. The drag starts on a
 * held cell beside the shell's ground, in tending, never on Choronzon; each cell it
 * passes over is added when it is the shell's, beside the last and not yet on the
 * chain, and passing back over the one before the last takes the last off.
 * Before the first of the shell's cells it may move along the hive's ground. UI
 * state, never saved: let go, the chain is sent as `setBeeline`. Pure.
 */
import { beelineGoesOn, beelineStart, waitsFor, type GameState } from '../engine/engine';

/** A drag drawing the beeline: the held cell it starts from, and the shell's cells drawn so far. */
export interface Tracing {
  readonly from: string;
  readonly cells: readonly string[];
}

/** Whether a drag starting on `key` draws the beeline: in tending, not on Choronzon, from a held cell beside the shell's ground. */
export const tracesFrom = (state: GameState, key: string): boolean => waitsFor(state, 'setBeeline') === null && beelineStart(state, key);

/** `tracing` with the drag over `key`. */
export function traceOver(state: GameState, tracing: Tracing, key: string): Tracing {
  const { cells: chain, from } = tracing;
  const last = chain.at(-1) ?? from;
  if (key === last) return tracing;
  if (chain.length > 0 && key === (chain.at(-2) ?? from)) return { from, cells: chain.slice(0, -1) };
  if (chain.length === 0 && tracesFrom(state, key)) return { from: key, cells: [] };
  return beelineGoesOn(state, from, chain, key) ? { from, cells: [...chain, key] } : tracing;
}
