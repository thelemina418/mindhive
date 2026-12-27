/**
 * Versions 21 and 23 of the save (ADR 0025): the orders' `capped` named
 * `onlyUsable`, and their `push` the aim. Apart from `migrations.ts` for its
 * length.
 */
import { isPlain, renamedEntry } from './shape';

/** The Grimoire's entry for the order before version 23. */
export const OLD_AIM_ENTRY = 'Push';

/**
 * A version 22 state with its orders' `push` renamed `aim` (ADR 0025): a
 * save with a rally marker set aims at it, `rally`, as its soldiers already
 * did; any other keeps its choice. Orders that already hold an aim (as
 * `tendedHive` writes them, through the engine) keep it unless a marker is
 * set. The Grimoire's entry read keeps its place under its new name.
 */
export function withAim(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.orders)) return state;
  const { push, ...orders } = state.orders;
  const aim = typeof orders.rally === 'string' ? 'rally' : (orders.aim ?? push);
  return { ...state, orders: { ...orders, aim }, grimoire: renamedEntry(state.grimoire, OLD_AIM_ENTRY, 'Aim') };
}

/** A version 20 state with its orders' `capped` renamed `onlyUsable`, the value kept; orders without it (as `tendedHive` writes them) are untouched. */
export function withOnlyUsable(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.orders) || !('capped' in state.orders)) return state;
  const { capped, ...orders } = state.orders;
  return { ...state, orders: { onlyUsable: capped, ...orders } };
}
