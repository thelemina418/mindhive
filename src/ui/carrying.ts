/**
 * What a drag on the map carries in tending (spec 09, Buildings): the
 * building on a cell, to any cell that would take it. The Inspector's `Move`
 * arms the same move. Every move asks `permits`. Pure.
 */
import { buildingOn, permits, type BuildingKind, type GameState, type Intent } from '../engine/engine';

/** The intent that moves `building` to the cell `to`. */
export const moveTo = (building: BuildingKind, to: string): Intent => ({ type: 'moveBuilding', building, to });

/** Whether `building` has any cell to move to now. */
export const mayMoveNow = (state: GameState, building: BuildingKind): boolean => Object.keys(state.map.cells).some((to) => permits(state, moveTo(building, to)) === true);

/** What a drag from `key` sends, for the cell it is let go on: moving its building; null when it carries nothing, and pans. */
export function carryFrom(state: GameState, key: string): ((to: string) => Intent) | null {
  const building = buildingOn(state.buildings, key);
  return building !== null && mayMoveNow(state, building) ? (to) => moveTo(building, to) : null;
}
