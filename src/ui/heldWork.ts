/**
 * A Work picked up from the rail and not yet set down (spec 09, Works; #579):
 * which one, and the cells of the map that would take it. UI state, never
 * saved: nothing is ordered until it is set down on a cell. Pure.
 */
import { HEART, permits, workOn, worksOf, type GameState, type WorkKind } from '../engine/engine';
import { capitalise } from './words';
import { workName, workTime } from './workWords';

/** The Work in hand, and where the pointer was as it was picked up: null by keyboard or touch, where nothing follows a pointer. */
export interface Held {
  readonly kind: WorkKind;
  readonly at: { readonly x: number; readonly y: number } | null;
}

/** The cells a Work of `kind` may be set down on now: a free one while the Lodge allows more, else those whose own it would replace. */
export const cellsFor = (s: GameState, kind: WorkKind): ReadonlySet<string> => new Set(Object.keys(s.map.cells).filter((cell) => permits(s, { type: 'orderWork', cell, kind }) === true));

/** What setting `kind` down on `cell` would do, or why it can't be; what to do, with no cell pointed at. */
export function setsDown(s: GameState, kind: WorkKind, cell: string | null): string {
  if (cell === null || !s.map.cells[cell]) return 'Click a cell for it.';
  const here = workOn(s, cell);
  if (permits(s, { type: 'orderWork', cell, kind }) === true) return here === null ? `${capitalise(workTime(s, cell))} to build it here.` : `It takes the place of the ${workName(here.kind)} here.`;
  if (s.map.cells[cell].side === 'shell') return 'Not on the hollow’s ground.';
  if (cell === HEART) return 'Not on the Heart.';
  if (here?.kind === kind) return 'This cell has one.';
  const { has, may } = worksOf(s);
  return has >= may ? 'None is free: set it down on another Work.' : 'Not on this cell.';
}
