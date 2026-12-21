/**
 * What a drag on the map carries in tending (spec 04, Placement and sites;
 * spec 07, Talismans: dragged on a pointer that can drag): a cell's
 * building or site, to any cell that would take it, else the talisman on
 * top of it, to another held cell. The Inspector's `Move` arms the same
 * moves. Every move asks `permits`. Pure.
 */
import { permits, talismanOnTop, type GameState, type Intent } from '../engine/engine';

/** What a drag from `key` sends, for the cell it is let go on: moving its building or site, else its talisman on top; null when it carries nothing, and pans. */
export function carryFrom(state: GameState, key: string): ((to: string) => Intent) | null {
  const cells = Object.keys(state.map.cells);
  const may = (move: (to: string) => Intent): boolean => cells.some((to) => permits(state, move(to)) === true);
  const building = (to: string): Intent => ({ type: 'moveBuilding', from: key, to });
  if (may(building)) return building;
  const t = talismanOnTop(state, key);
  if (t === null) return null;
  const charm = (to: string): Intent => ({ type: 'moveTalisman', planet: t.planet, from: key, to, points: t.points });
  return may(charm) ? charm : null;
}
