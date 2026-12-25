/**
 * Places and crowding (spec 09, Bees, Places; GLOSSARY.md, Places, Crowd):
 * so many bees at one spot work in full, and each one past them does
 * `crowd.does` of it, never nothing. How many places a held cell and an edge
 * of the front have is here too. What a building has room for is its lever's
 * (`levers.ts`). Pure.
 */
import { edgePlaces } from './demons';
import { frontOf } from './front';
import { buildingOn } from './levers';
import { neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import type { Buildings, GameState } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The work `bees` do at a spot of `places`, in bees working in full: those past the places each count `crowd.does`. */
export const worksAs = (bees: number, places: number): number => Math.min(bees, places) + Math.max(0, bees - places) * TUNING.crowd.does;

/** How many of `over` bees crowding `spots` spots evenly stand at spot `i`, from 0: whole bees, the first spots taking the odd ones. */
export const crowdOn = (over: number, spots: number, i: number): number => Math.floor(over / spots) + (i < over % spots ? 1 : 0);

/** The edges of the front in `cells` (GLOSSARY.md, Edge): each held cell beside each cell of hers. */
export function edgesOf(shell: Shell, cells: Cells): number {
  let n = 0;
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    for (const b of neighbours(shell, key)) if (cells[b]?.side === 'hive') n++;
  }
  return n;
}

/** The soldiers' places along the front now: `places.soldiers` at each of its edges, and a Bael's at each into a Bael (`edgePlaces`). */
export const frontPlaces = (state: Pick<GameState, 'map' | 'ladder'>): number => {
  const shell = shellOf(state);
  const { cells } = state.map;
  return frontOf(shell, cells).reduce((n, key) => n + neighbours(shell, key).filter((b) => cells[b]?.side === 'hive').length * edgePlaces(shell, cells, key), 0);
};

/** The workers' places on the held cell `key`: `places.workers`, and none on a building's cell. */
export const workerPlaces = (buildings: Buildings, key: string): number => (buildingOn(buildings, key) !== null ? 0 : TUNING.places.workers);

/** The workers' places on all the hive's ground now. */
export const groundPlaces = (state: Pick<GameState, 'map' | 'buildings'>): number =>
  Object.entries(state.map.cells).reduce((n, [key, cell]) => (cell.side === 'hive' ? n + workerPlaces(state.buildings, key) : n), 0);
