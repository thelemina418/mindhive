/**
 * Placement (spec 04, The tended hive, The propolis, placement and sites;
 * ADR 0018): the player putting a building on a cell in tending. It costs
 * propolis and no honey, and needs its propolis free: on held
 * ground it stands at once at level 1, anywhere else it is a site, holding
 * its points until the hive raises it (`play`). Standing buildings and sites
 * move, free, keeping their levels and their place in the build-up order,
 * and are taken down: its propolis freed, its levels lost, and the bees past
 * the room it gave back to the workers and soldiers. Each action is legal
 * only when it changes something. Pure.
 */
import { depthOf, HEART, heartOf, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { byKey } from './front';
import { copyPrice, kindsHeld, propolisFree } from './buildings';
import { roomsAfter } from './caste-mix';
import type { BuildingKind, Buildings, GameState } from './state';

/** Whether `cell` is open to a building: on the map, neither heart, and nothing standing or marked there. */
export const open = (state: Pick<GameState, 'map' | 'ladder' | 'buildings' | 'sites'>, cell: string): boolean =>
  state.map.cells[cell] !== undefined && cell !== HEART && cell !== heartOf(shellOf(state)) && state.buildings[cell] === undefined && state.sites[cell] === undefined;

/** Whether `kind` may be placed on `cell` now: a kind held, its propolis free, on an open cell. */
export const mayPlace = (state: GameState, kind: BuildingKind, cell: string): boolean =>
  kindsHeld(state).includes(kind) && propolisFree(state, kind) && open(state, cell);

/** How a building of `kind` placed on `cell` would stand: at once on held ground, else as a site. */
export const placedAs = (state: GameState, cell: string): 'standing' | 'site' => (state.map.cells[cell]?.side === 'hive' ? 'standing' : 'site');

/** `state` with `kind` placed on `cell` (`placedAs`), holding the propolis its copy costs (`copyPrice`); the very same state for a placement that may not be made. */
export function place(state: GameState, kind: BuildingKind, cell: string): GameState {
  if (!mayPlace(state, kind, cell)) return state;
  const propolisHeld = { ...state.propolisHeld, [cell]: copyPrice(state, kind) };
  if (placedAs(state, cell) === 'site') return { ...state, sites: { ...state.sites, [cell]: kind }, propolisHeld };
  return { ...state, buildings: { ...state.buildings, [cell]: kind }, propolisHeld };
}

/**
 * Whether what stands or is marked on `from` may move to `to`: a standing
 * building to an open held cell, staying standing; a site to any cell
 * `place` would accept for its kind, staying a site.
 */
export function mayMove(state: GameState, from: string, to: string): boolean {
  if (state.buildings[from] !== undefined) return open(state, to) && state.map.cells[to]!.side === 'hive';
  return state.sites[from] !== undefined && open(state, to);
}

/** `record` with what is kept on `from` kept on `to` instead. */
function moved<T>(record: Readonly<Record<string, T>>, from: string, to: string): Record<string, T> {
  const { [from]: kept, ...rest } = record;
  return kept === undefined ? rest : { ...rest, [to]: kept };
}

/** `state` with the building or site on `from` moved to `to`, its level, the propolis it holds and its entries in the build-up order with it; the very same state for a move that may not be made. */
export function moveBuilding(state: GameState, from: string, to: string): GameState {
  if (!mayMove(state, from, to)) return state;
  const field = state.buildings[from] !== undefined ? 'buildings' : 'sites';
  const buildUp = state.orders.buildUp.map((k) => (k === from ? to : k));
  return { ...state, [field]: moved(state[field], from, to), buildingLevels: moved(state.buildingLevels, from, to), propolisHeld: moved(state.propolisHeld, from, to), orders: { ...state.orders, buildUp } };
}

/** Whether a building stands or a site is marked on `cell` to be taken down. */
export const mayTakeDown = (state: GameState, cell: string): boolean => state.buildings[cell] !== undefined || state.sites[cell] !== undefined;

/**
 * `state` with the building or site on `cell` taken down: its propolis freed,
 * its levels lost, its entries out of the build-up order, and the nurses
 * and builders past the room left back among the workers and soldiers. The very same state with neither there.
 */
export function takeDown(state: GameState, cell: string): GameState {
  if (!mayTakeDown(state, cell)) return state;
  const field = state.buildings[cell] !== undefined ? 'buildings' : 'sites';
  const { [cell]: _gone, ...rest } = state[field];
  const { [cell]: _level, ...buildingLevels } = state.buildingLevels;
  const { [cell]: _held, ...propolisHeld } = state.propolisHeld;
  const down = { ...state, [field]: rest, buildingLevels, propolisHeld, orders: { ...state.orders, buildUp: state.orders.buildUp.filter((k) => k !== cell) } };
  return roomsAfter(down);
}

/** A site the hive may raise: its cell and its kind. */
export interface Site {
  readonly key: string;
  readonly kind: BuildingKind;
}

/**
 * The sites the hive may raise (spec 04, The tended hive, The propolis,
 * placement and sites): each on held ground, nearest the Heart first (lowest
 * depth, then key). A site already holds its points and waits for no honey.
 */
export const raisable = (shell: Shell, cells: Readonly<Record<string, Cell>>, sites: Buildings): Site[] =>
  Object.entries(sites)
    .filter(([key]) => cells[key]?.side === 'hive')
    .map(([key, kind]) => ({ key, kind }))
    .sort((a, b) => depthOf(shell, a.key) - depthOf(shell, b.key) || byKey(a.key, b.key));
