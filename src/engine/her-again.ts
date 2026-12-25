/**
 * A cell her husk takes back (spec 09, Push back; Lost ground): hers again
 * at part of its full hold, its wax gone, with
 * half its levels (kept beside the map), and a building on it is stopped
 * where it stands, its level and its bees kept. Pure but for the cells,
 * which `play` steps in place.
 */
import { D } from './num';
import { buildingOn } from './levers';
import { fullShellHold, type Cell } from './map';
import type { Shell } from './shells';
import { levelIn, levelKept } from './cell-levels';
import type { Buildings, ByKind, CellLevels, CellWax } from './state';

/** The wax and levels kept beside the map, and the count of buildings stopped. */
export interface Kept {
  readonly wax: CellWax;
  readonly levels: CellLevels;
  readonly buildingsLost: ByKind;
}

/** `kept` once her husk takes `key` back, `cells` written in place: hers at `back` of its full hold, its wax gone and half its levels, and the work toward its next, with them. */
export function takenBack(shell: Shell, cells: Record<string, Cell>, key: string, back: number, { wax, levels, buildingsLost }: Kept, buildings: Buildings): Kept {
  cells[key] = { ...cells[key]!, side: 'shell', hold: D(fullShellHold(shell, key).toNumber() * back) };
  const kind = buildingOn(buildings, key);
  return {
    wax: Object.fromEntries(Object.entries(wax).filter(([k]) => k !== key)),
    levels: levels[key] === undefined ? levels : { ...levels, [key]: { level: levelKept(levelIn(levels, key)), work: 0 } },
    buildingsLost: kind === null ? buildingsLost : { ...buildingsLost, [kind]: buildingsLost[kind] + 1 },
  };
}
