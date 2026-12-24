/**
 * What a drag on the map carries in tending (spec 04, Placement and sites): a
 * cell's building or site, to any cell that would take it. The Inspector's
 * `Move` arms the same move. Every move asks `permits`. Pure.
 */
import { permits, type GameState, type Intent } from '../engine/engine';

/** What a drag from `key` sends, for the cell it is let go on: moving its building or site; null when it carries nothing, and pans. */
export function carryFrom(state: GameState, key: string): ((to: string) => Intent) | null {
  const move = (to: string): Intent => ({ type: 'moveBuilding', from: key, to });
  return Object.keys(state.map.cells).some((to) => permits(state, move(to)) === true) ? move : null;
}
