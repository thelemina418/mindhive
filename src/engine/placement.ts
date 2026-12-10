/**
 * Placement (spec 04, Placement and sites; ADR 0018): the player putting a
 * building on a cell in tending. On held ground the hive can pay for, it
 * stands at once and its honey is paid; anywhere else it is a site, which
 * costs nothing until the hive raises it (`play`). Temenos's first building
 * placed on held ground stands with its honey paid. Standing buildings and
 * sites move, free, and are taken down: a building's points are freed and no
 * honey returns. Each action is legal only when it changes something. Pure.
 */
import { gte, sub } from './num';
import { HEART, heartOf } from './map';
import { shellOf } from './shells';
import { kindsHeld, pointsFree, price } from './buildings';
import { forbids } from './vows';
import { inBivouac, type BuildingKind, type GameState } from './state';

/** Whether `cell` is open to a building of `kind`: on the map, neither heart, nothing standing or marked there, and for a nectary not a deposit. */
function open(state: GameState, kind: BuildingKind, cell: string): boolean {
  const target = state.map.cells[cell];
  if (target === undefined || cell === HEART || cell === heartOf(shellOf(state))) return false;
  if (state.buildings[cell] !== undefined || state.sites[cell] !== undefined) return false;
  return kind !== 'nectary' || target.yield <= 1;
}

/** Whether `kind` may be placed on `cell` now: a kind held and no vow forbids (Unwalled's fort), out of the bivouac, on an open cell. */
export const mayPlace = (state: GameState, kind: BuildingKind, cell: string): boolean =>
  !inBivouac(state) && kindsHeld(state).includes(kind) && !forbids(state.vows, kind) && open(state, kind, cell);

/** How a building of `kind` placed on `cell` would stand: at once and paid by Temenos, at once paying its honey, or as a site. */
export function placedAs(state: GameState, kind: BuildingKind, cell: string): 'temenos' | 'paid' | 'site' {
  if (state.map.cells[cell]?.side !== 'hive' || !pointsFree(state, kind)) return 'site';
  if (state.temenos === 'unspent') return 'temenos';
  return gte(state.honey, price(shellOf(state), kind)) ? 'paid' : 'site';
}

/** `state` with `kind` placed on `cell` (`placedAs`); the very same state for a placement that may not be made. */
export function place(state: GameState, kind: BuildingKind, cell: string): GameState {
  if (!mayPlace(state, kind, cell)) return state;
  const as = placedAs(state, kind, cell);
  if (as === 'site') return { ...state, sites: { ...state.sites, [cell]: kind } };
  const buildings = { ...state.buildings, [cell]: kind };
  if (as === 'temenos') return { ...state, buildings, temenos: 'spent' };
  return { ...state, buildings, honey: sub(state.honey, price(shellOf(state), kind)) };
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

/** `state` with the building or site on `from` moved to `to`; the very same state for a move that may not be made. */
export function moveBuilding(state: GameState, from: string, to: string): GameState {
  if (!mayMove(state, from, to)) return state;
  const field = state.buildings[from] !== undefined ? 'buildings' : 'sites';
  const { [from]: kind, ...rest } = state[field];
  return { ...state, [field]: { ...rest, [to]: kind! } };
}

/** Whether a building stands or a site is marked on `cell` to be taken down. */
export const mayTakeDown = (state: GameState, cell: string): boolean => state.buildings[cell] !== undefined || state.sites[cell] !== undefined;

/** `state` with the building or site on `cell` taken down: a building's points freed, no honey back. The very same state with neither there. */
export function takeDown(state: GameState, cell: string): GameState {
  if (!mayTakeDown(state, cell)) return state;
  const field = state.buildings[cell] !== undefined ? 'buildings' : 'sites';
  const { [cell]: _gone, ...rest } = state[field];
  return { ...state, [field]: rest };
}
