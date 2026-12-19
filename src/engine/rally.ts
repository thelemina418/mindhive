/**
 * The rally marker (spec 04, Orders; ADR 0025): one cell of the map, or
 * none, set in tending. It is one of the aim's four choices: while the aim
 * is `rally`, soldiers and champions take the front nearest it first (the
 * strike's order, `strike.ts`); under any other aim it has no effect.
 * Marking a cell sets the aim to `rally`. It steers soldiers only (ADR
 * 0018); the plain player's sites break their ties toward it
 * while the aim is `rally` (`src/pace/sites.ts`). Pure.
 */
import { byKey } from './front';
import { distance } from './map';
import { CHORONZON, type Shell } from './shells';
import { unmarked, type Aim, type GameState } from './state';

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
 * The aim in effect (ADR 0025): the orders' aim, but `wide` for an aim of
 * `rally` with no marker in effect (none set, or on Choronzon). The orders
 * keep the aim as written, so the marker steers again when she is left.
 */
export const aimInEffect = (state: GameState): Aim => (state.orders.aim === 'rally' && rallyInEffect(state) === null ? 'wide' : state.orders.aim);

/** The first of `keys`, equally ranked candidate cells, by `byRally`; null with none. */
export const nearestRally = (shell: Shell, keys: readonly string[], rally: string | null): string | null => [...keys].sort(byRally(shell, rally))[0] ?? null;

/** Whether `setRally` would change something: a cell of hers or none (spec 04, The tended hive, Orders), and not the marker set. Never on Choronzon, who scatters it. */
export const mayRally = (state: GameState, rally: string | null): boolean =>
  !scattered(state) && rally !== state.orders.rally && (rally === null || state.map.cells[rally]?.side === 'shell');

/**
 * `state` with the rally marker set at `rally`, and the aim set to `rally`
 * with it; or the marker cleared, an aim of `rally` going back to `wide`
 * (`unmarked`). A marker first set flags its Grimoire entry.
 */
export function setRally(state: GameState, rally: string | null): GameState {
  if (rally === null) return { ...state, orders: unmarked(state.orders) };
  const { flagged } = state.grimoire;
  const grimoire = flagged.includes('Rally marker') ? state.grimoire : { ...state.grimoire, flagged: [...flagged, 'Rally marker' as const] };
  return { ...state, orders: { ...state.orders, rally, aim: 'rally' }, grimoire };
}
