/**
 * A cell her husk takes back (spec 02, The tended hive, Push back; spec 09,
 * Lost ground): hers again at part of its full hold, its walls gone, with
 * half its levels (kept beside the map), and a building on it is stopped
 * where it stands, its level and its bees kept. Pure but for the cells,
 * which `play` steps in place.
 */
import { D } from './num';
import { buildingOn } from './levers';
import { fullShellHold, type Cell } from './map';
import type { Shell } from './shells';
import { levelIn, levelKept } from './cell-levels';
import type { Buildings, ByKind, CellLevels, CellWalls } from './state';

/** The walls and levels kept beside the map, and the count of buildings stopped. */
export interface Kept {
  readonly walls: CellWalls;
  readonly levels: CellLevels;
  readonly buildingsLost: ByKind;
}

/** `kept` once her husk takes `key` back, `cells` written in place: hers at `back` of its full hold, its walls gone and half its levels, and the work toward its next, with them. */
export function takenBack(shell: Shell, cells: Record<string, Cell>, key: string, back: number, { walls, levels, buildingsLost }: Kept, buildings: Buildings): Kept {
  cells[key] = { ...cells[key]!, side: 'shell', hold: D(fullShellHold(shell, key).toNumber() * back) };
  const kind = buildingOn(buildings, key);
  return {
    walls: Object.fromEntries(Object.entries(walls).filter(([k]) => k !== key)),
    levels: levels[key] === undefined ? levels : { ...levels, [key]: { level: levelKept(levelIn(levels, key)), work: 0 } },
    buildingsLost: kind === null ? buildingsLost : { ...buildingsLost, [kind]: buildingsLost[kind] + 1 },
  };
}
