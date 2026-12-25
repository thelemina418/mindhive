/**
 * Where bees may work (GLOSSARY.md, Room; spec 02, Castes and room): how many
 * workers a held cell takes, and how many soldiers the front can use. What a
 * building has room for is its lever's (`levers.ts`). Pure.
 */
import { combIn, combRoom } from './comb-levels';
import { edgeCap } from './demons';
import { frontOf } from './front';
import { buildingOn } from './levers';
import { neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import { levelIn } from './warmth';
import type { Buildings, CellLevels, Combs, GameState } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The edges of the front in `cells` (GLOSSARY.md, Edge): each held cell beside each cell of hers. */
export function edgesOf(shell: Shell, cells: Cells): number {
  let n = 0;
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    for (const b of neighbours(shell, key)) if (cells[b]?.side === 'hive') n++;
  }
  return n;
}

/** The soldiers the front can use now: `castes.perEdge` across each of its edges, and a Bael's cap across each into a Bael (`edgeCap`). */
export const frontRoom = (state: Pick<GameState, 'map' | 'ladder'>): number => {
  const shell = shellOf(state);
  const { cells } = state.map;
  return frontOf(shell, cells).reduce((n, key) => n + neighbours(shell, key).filter((b) => cells[b]?.side === 'hive').length * edgeCap(shell, cells, key), 0);
};

/** The workers' room on one held cell: `harvest.perCell`, `levels.room` more a level, and its comb's room (spec 04, Combs); none on a building's cell. */
export const workersRoom = (levels: CellLevels, buildings: Buildings, combs: Combs, key: string): number =>
  buildingOn(buildings, key) !== null ? 0 : TUNING.harvest.perCell + TUNING.levels.room * levelIn(levels, key) + combRoom(combIn(combs, key));

/** The workers' room on the held cell `key` now. */
export const cellRoom = (state: Pick<GameState, 'levels' | 'buildings' | 'combs'>, key: string): number => workersRoom(state.levels, state.buildings, state.combs, key);

/** The workers' room on all the hive's ground now. */
export const groundRoom = (state: Pick<GameState, 'map' | 'levels' | 'buildings' | 'combs'>): number =>
  Object.entries(state.map.cells).reduce((n, [key, cell]) => (cell.side === 'hive' ? n + cellRoom(state, key) : n), 0);
