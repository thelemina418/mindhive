/**
 * A cell her husk takes back (spec 02, The tended hive, Push back; spec 09,
 * Lost ground): hers again at part of its full hold, its walls gone. It
 * keeps its level (kept beside the map), and a building on it is stopped
 * where it stands, its level and its bees kept. Pure but for the cells,
 * which `play` steps in place.
 */
import { D } from './num';
import { buildingOn } from './levers';
import { fullShellHold, type Cell } from './map';
import type { Shell } from './shells';
import type { Buildings, ByKind, CellWalls } from './state';

/** `walls` and the count of buildings stopped once her husk takes `key` back, `cells` written in place: hers at `back` of its full hold, its walls gone. */
export function takenBack(shell: Shell, cells: Record<string, Cell>, key: string, back: number, walls: CellWalls, buildings: Buildings, buildingsLost: ByKind): { walls: CellWalls; buildingsLost: ByKind } {
  cells[key] = { ...cells[key]!, side: 'shell', hold: D(fullShellHold(shell, key).toNumber() * back) };
  const kind = buildingOn(buildings, key);
  return {
    walls: Object.fromEntries(Object.entries(walls).filter(([k]) => k !== key)),
    buildingsLost: kind === null ? buildingsLost : { ...buildingsLost, [kind]: buildingsLost[kind] + 1 },
  };
}
