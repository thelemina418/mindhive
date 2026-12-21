/**
 * Drawing the beeline by a drag (spec 04, The beeline): a drag from the
 * hive's ground across her cells draws an exact one. The drag starts on a
 * held cell beside her ground, in tending, never on Choronzon; each cell it
 * passes over is added when it is hers, beside the last and not yet on the
 * chain, and passing back over the one before the last takes the last off.
 * Before the first of her cells it may move along the hive's ground. UI
 * state, never saved: let go, the chain is sent as `setBeeline`. Pure.
 */
import { neighbours, scattered, shellOf, waitsFor, type GameState } from '../engine/engine';

/** A drag drawing the beeline: the held cell it starts from, and her cells drawn so far. */
export interface Tracing {
  readonly from: string;
  readonly cells: readonly string[];
}

/** Whether a drag starting on `key` draws the beeline: in tending, not on Choronzon, from a held cell beside her ground. */
export function tracesFrom(state: GameState, key: string): boolean {
  const { cells } = state.map;
  return waitsFor(state, 'setBeeline') === null && !scattered(state) && cells[key]?.side === 'hive' && neighbours(shellOf(state), key).some((n) => cells[n]?.side === 'shell');
}

/** `tracing` with the drag over `key`. */
export function traceOver(state: GameState, tracing: Tracing, key: string): Tracing {
  const { cells: chain, from } = tracing;
  const last = chain.at(-1) ?? from;
  if (key === last) return tracing;
  if (chain.length > 0 && key === (chain.at(-2) ?? from)) return { from, cells: chain.slice(0, -1) };
  if (chain.length === 0 && tracesFrom(state, key)) return { from: key, cells: [] };
  if (state.map.cells[key]?.side !== 'shell' || chain.includes(key) || !neighbours(shellOf(state), last).includes(key)) return tracing;
  return { from, cells: [...chain, key] };
}
