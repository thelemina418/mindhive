/**
 * Places and crowding (spec 09, Bees, Places; GLOSSARY.md, Places, Crowd):
 * so many bees at one spot work in full, and each one past them does
 * `crowd.does` of it, never nothing. How many places a held cell and an edge
 * of the front have is here too. What a building has room for is its lever's
 * (`levers.ts`). Pure.
 */
import { edgePlaces } from './demons';
import { frontOf } from './front';
import { neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import type { GameState } from './state';
import { placesFrom, stoodOf, thrownOn, workerPlaces } from './work-rules';

type Cells = Readonly<Record<string, Cell>>;

/** The work `bees` do at a spot of `places`, in bees working in full: those past the places each count `does`, `crowd.does` where no Work eases it (`crowdDoes`). */
export const worksAs = (bees: number, places: number, does: number = TUNING.crowd.does): number => Math.min(bees, places) + Math.max(0, bees - places) * does;

/** How many of `over` bees crowding `spots` spots evenly stand at spot `i`, from 0: whole bees, the first spots taking the odd ones. */
export const crowdOn = (over: number, spots: number, i: number): number => Math.floor(over / spots) + (i < over % spots ? 1 : 0);

/** The edges of the front in `cells` (GLOSSARY.md, Edge): each held cell beside each cell of the shell's. */
export function edgesOf(shell: Shell, cells: Cells): number {
  let n = 0;
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    for (const b of neighbours(shell, key)) if (cells[b]?.side === 'hive') n++;
  }
  return n;
}

/** The soldiers' places along the front now: `places.soldiers` at each of its edges, and a Bael's at each into a Bael (`edgePlaces`), twice as many from a Gatehouse, and those an Onager's soldiers have at the cells past the ones beside it. */
export const frontPlaces = (state: Pick<GameState, 'map' | 'ladder' | 'vow' | 'groundworks' | 'hero' | 'abilities' | 'research'>): number => {
  const shell = shellOf(state);
  const { cells } = state.map;
  const stood = stoodOf(state);
  const into = (key: string): number => neighbours(shell, key).reduce((n, b) => (cells[b]?.side === 'hive' ? n + placesFrom(stood, b, edgePlaces(shell, cells, key)) : n), 0);
  const thrown = [...thrownOn(shell, cells, stood)].reduce((n, [key, from]) => n + from.reduce((m, b) => m + placesFrom(stood, b, edgePlaces(shell, cells, key)), 0), 0);
  return frontOf(shell, cells).reduce((n, key) => n + into(key), thrown);
};

/** The workers' places on all the hive's ground now: `places.workers` on each held cell, and a Granary's more (`workerPlaces`). */
export const groundPlaces = (state: Pick<GameState, 'map' | 'groundworks' | 'hero' | 'abilities' | 'research' | 'ladder' | 'vow'>): number => {
  const stood = stoodOf(state);
  return Object.entries(state.map.cells).reduce((n, [key, cell]) => (cell.side === 'hive' ? n + workerPlaces(stood, key) : n), 0);
};
