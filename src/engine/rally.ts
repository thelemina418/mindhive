/**
 * The rally marker (spec 04, Orders): one cell of the map, or none, set in
 * tending. Soldiers favour front cells near it (its pull is in `pushKey`),
 * and deployment breaks its ties toward it. Pure.
 */
import { front } from './front';
import { depthOf, distance } from './map';
import { TUNING } from './tuning';
import type { GameState } from './state';

const byKey = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Deployment's tie-break (spec 04, Buildings), as a sort's comparison: among
 * cells its own rule ranks equal, the one nearest the rally marker first,
 * then by key. With no marker, by key alone.
 */
export const byRally =
  (rally: string | null) =>
  (a: string, b: string): number =>
    (rally === null ? 0 : distance(a, rally) - distance(b, rally)) || byKey(a, b);

/**
 * The rally readout (spec 04, Orders): the marker's depth and how many front
 * cells lie within `rally.near` of it (`Rally · depth 5 · 2 front cells
 * near`), or `Rally · none`.
 */
export function rallyReadout(state: GameState): { name: string; value: string; effect: string | null } {
  const rally = state.orders.rally;
  if (rally === null) return { name: 'Rally', value: 'none', effect: null };
  const near = front(state).filter((key) => distance(key, rally) <= TUNING.rally.near).length;
  return { name: 'Rally', value: `depth ${depthOf(rally)}`, effect: `${near} front ${near === 1 ? 'cell' : 'cells'} near` };
}

/** The first of `keys`, equally ranked candidate cells, by `byRally`; null with none. */
export const nearestRally = (keys: readonly string[], rally: string | null): string | null => [...keys].sort(byRally(rally))[0] ?? null;

/** Whether `setRally` would change something: a cell of the map or none, and not the marker set. */
export const mayRally = (state: GameState, rally: string | null): boolean =>
  rally !== state.orders.rally && (rally === null || Object.hasOwn(state.map.cells, rally));

/** `state` with the rally marker set at `rally`, or cleared. A marker first set flags its Grimoire entry. */
export function setRally(state: GameState, rally: string | null): GameState {
  const { flagged } = state.grimoire;
  const grimoire = rally === null || flagged.includes('Rally marker') ? state.grimoire : { ...state.grimoire, flagged: [...flagged, 'Rally marker' as const] };
  return { ...state, orders: { ...state.orders, rally }, grimoire };
}
