/**
 * The rally marker (spec 04, Orders): one cell of the map, or none, set in
 * tending. Soldiers favour front cells near it (its pull is in `pushKey`).
 * It steers soldiers only (ADR 0018); the plain player's sites break their
 * ties toward it (`src/pace/sites.ts`). Pure.
 */
import { byKey, front } from './front';
import { depthOf, distance } from './map';
import { CHORONZON, shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import type { GameState, OrderReadout } from './state';

/** Whether the shell is Choronzon, who scatters the rally marker (spec 08): the only shell rule in the game. */
export const scattered = (state: GameState): boolean => state.ladder.shell === CHORONZON;

/**
 * The rally marker in effect (spec 08, Choronzon and the supernal shells):
 * none while the shell is Choronzon, the orders' marker otherwise. Every
 * reader of the marker reads it; the orders keep the marker as written.
 */
export const rallyInEffect = (state: GameState): string | null => (scattered(state) ? null : state.orders.rally);

/**
 * The plain player's tie-break for its sites (`src/pace/sites.ts`), as a sort's comparison: among
 * cells its own rule ranks equal, the one nearest the rally marker first,
 * then by key. With no marker, by key alone.
 */
export const byRally =
  (shell: Shell, rally: string | null) =>
  (a: string, b: string): number =>
    (rally === null ? 0 : distance(shell, a, rally) - distance(shell, b, rally)) || byKey(a, b);

/**
 * The rally readout (spec 04, Orders): the marker's depth and how many front
 * cells lie within `rally.near` of it (`Rally · depth 5 · 2 front cells
 * near`), or `Rally · none`; on Choronzon `Rally · scattered by Choronzon`.
 */
export function rallyReadout(state: GameState): OrderReadout {
  if (scattered(state)) return { name: 'Rally', value: 'scattered by Choronzon', effect: null };
  const rally = rallyInEffect(state);
  if (rally === null) return { name: 'Rally', value: 'none', effect: null };
  const shell = shellOf(state);
  const near = front(state).filter((key) => distance(shell, key, rally) <= TUNING.rally.near).length;
  return { name: 'Rally', value: `depth ${depthOf(shell, rally)}`, effect: `${near} front ${near === 1 ? 'cell' : 'cells'} near` };
}

/** The first of `keys`, equally ranked candidate cells, by `byRally`; null with none. */
export const nearestRally = (shell: Shell, keys: readonly string[], rally: string | null): string | null => [...keys].sort(byRally(shell, rally))[0] ?? null;

/** Whether `setRally` would change something: a cell of hers or none (spec 04, The tended hive, Orders), and not the marker set. Never on Choronzon, who scatters it. */
export const mayRally = (state: GameState, rally: string | null): boolean =>
  !scattered(state) && rally !== state.orders.rally && (rally === null || state.map.cells[rally]?.side === 'shell');

/** `state` with the rally marker set at `rally`, or cleared. A marker first set flags its Grimoire entry. */
export function setRally(state: GameState, rally: string | null): GameState {
  const { flagged } = state.grimoire;
  const grimoire = rally === null || flagged.includes('Rally marker') ? state.grimoire : { ...state.grimoire, flagged: [...flagged, 'Rally marker' as const] };
  return { ...state, orders: { ...state.orders, rally }, grimoire };
}
