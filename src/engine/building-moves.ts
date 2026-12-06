/**
 * Tending the standing buildings (spec 04, Tending the buildings): moving one
 * to another free held cell, never the Heart, at no cost and with no delay,
 * and taking one down, which frees its points and returns no honey. Neither
 * is a deployment, so neither counts in the report. Each is legal only when
 * it changes something. Pure.
 */
import { HEART } from './map';
import type { GameState } from './state';

/** Whether the building on `from` may move to `to`: one stands there, and `to` is a free held cell other than the Heart. */
export function mayMove(state: GameState, from: string, to: string): boolean {
  const target = state.map.cells[to];
  return state.buildings[from] !== undefined && to !== HEART && target?.side === 'hive' && state.buildings[to] === undefined;
}

/** `state` with the building on `from` moved to `to`; the very same state for a move that may not be made. */
export function moveBuilding(state: GameState, from: string, to: string): GameState {
  if (!mayMove(state, from, to)) return state;
  const { [from]: kind, ...rest } = state.buildings;
  return { ...state, buildings: { ...rest, [to]: kind! } };
}

/** Whether a building stands on `cell` to be taken down. */
export const mayTakeDown = (state: GameState, cell: string): boolean => state.buildings[cell] !== undefined;

/** `state` with the building on `cell` taken down; the very same state with none there. */
export function takeDown(state: GameState, cell: string): GameState {
  if (!mayTakeDown(state, cell)) return state;
  const { [cell]: _gone, ...rest } = state.buildings;
  return { ...state, buildings: rest };
}
