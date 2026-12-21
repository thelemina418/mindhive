/**
 * Version 34 of the save (#455): the rally marker replaced by the beeline
 * (spec 04, The beeline). A marker set is read as a beeline of that one
 * cell, drawn over the aim `wide`; an aim of `rally` is the beeline's aim,
 * or `wide` with no marker; the Grimoire's Rally marker entry, read or
 * flagged, is its Beeline entry. A state of the wrong shape is passed on
 * for the shape check.
 */
import { isPlain } from './shape';

/** The Grimoire's entry for the beeline before version 34. */
export const OLD_BEELINE_ENTRY = 'Rally marker';

/** `state` with its rally marker a one-cell beeline, its aim renamed with it, and the Grimoire's entry renamed. */
export function withBeeline(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.orders)) return state;
  const { rally, ...orders } = state.orders;
  const beeline = typeof rally === 'string' ? { cells: [rally], was: 'wide' } : (orders.beeline ?? null);
  const aim = orders.aim === 'rally' ? (beeline === null ? 'wide' : 'beeline') : orders.aim;
  const renamed = (list: unknown): unknown => (Array.isArray(list) ? list.map((c: unknown) => (c === OLD_BEELINE_ENTRY ? 'Beeline' : c)) : list);
  const grimoire = isPlain(state.grimoire) ? { ...state.grimoire, seen: renamed(state.grimoire.seen), flagged: renamed(state.grimoire.flagged) } : state.grimoire;
  return { ...state, orders: { ...orders, aim, beeline }, grimoire };
}
