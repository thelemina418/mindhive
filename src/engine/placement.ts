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
import { copyPrice, kindsHeld, propolis, propolisFree } from './buildings';
import { roomsAfter } from './caste-mix';
import type { BuildingKind, Buildings, GameState } from './state';

/** Whether `cell` is open to a building of `kind`: on the map, neither heart, nothing standing or marked there, and for a nectary not a deposit. */
export function open(state: Pick<GameState, 'map' | 'ladder' | 'buildings' | 'sites'>, kind: BuildingKind, cell: string): boolean {
  const target = state.map.cells[cell];
  if (target === undefined || cell === HEART || cell === heartOf(shellOf(state))) return false;
  if (state.buildings[cell] !== undefined || state.sites[cell] !== undefined) return false;
  return kind !== 'nectary' || target.yield <= 1;
}

/** Whether `kind` may be placed on `cell` now: a kind held, its propolis free, on an open cell. */
export const mayPlace = (state: GameState, kind: BuildingKind, cell: string): boolean =>
  kindsHeld(state).includes(kind) && propolisFree(state, kind) && open(state, kind, cell);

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
  const standing = state.buildings[from];
  if (standing !== undefined) return open(state, standing, to) && state.map.cells[to]!.side === 'hive';
  const site = state.sites[from];
  return site !== undefined && open(state, site, to);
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
 * its levels lost, its entries out of the build-up order, and the nurses,
 * builders and champions past the room left back among the workers and
 * soldiers. The very same state with neither there.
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

/**
 * `state` with the building on `cell` stood down to a site if the propolis
 * no longer covers what stands and is marked (spec 07, ♃'s 3-point
 * talisman, #433, once it leaves `cell`): it keeps its level, leaves the
 * build-up order, and rises again when the propolis covers it beside the
 * buildings standing. The very same state otherwise.
 */
export function unpaidStandsDown(state: GameState, cell: string): GameState {
  const kind = state.buildings[cell];
  const { used, total } = propolis(state);
  if (kind === undefined || used <= total) return state;
  const { [cell]: _gone, ...buildings } = state.buildings;
  return roomsAfter({ ...state, buildings, sites: { ...state.sites, [cell]: kind }, orders: { ...state.orders, buildUp: state.orders.buildUp.filter((k) => k !== cell) } });
}

/** A site the hive may raise: its cell and its kind. */
export interface Site {
  readonly key: string;
  readonly kind: BuildingKind;
}

/**
 * The sites the hive may raise (spec 04, The tended hive, The propolis,
 * placement and sites): each on held ground whose building `fits` the
 * propolis beside those standing, nearest the Heart first (lowest depth,
 * then key). A site already holds its points and waits for no honey; only
 * one stood down for propolis (`unpaidStandsDown`) waits for it.
 */
export function raisable(shell: Shell, cells: Readonly<Record<string, Cell>>, sites: Buildings, fits: (key: string, kind: BuildingKind) => boolean = () => true): Site[] {
  const out: Site[] = [];
  for (const [key, kind] of Object.entries(sites)) if (cells[key]?.side === 'hive' && fits(key, kind)) out.push({ key, kind });
  return out.sort((a, b) => depthOf(shell, a.key) - depthOf(shell, b.key) || byKey(a.key, b.key));
}
