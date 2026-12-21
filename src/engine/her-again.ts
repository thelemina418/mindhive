/**
 * A cell her husk takes back (spec 02, The tended hive, Push back): hers
 * again at part of its full hold, its walls gone; it keeps its level (kept
 * beside the map), and a building on it stands down to a site, leaving the
 * build-up order, to rise again when the hive retakes the cell. Pure but
 * for the cells, which `play` steps in place.
 */
import { D } from './num';
import { fullShellHold, type Cell } from './map';
import type { Shell } from './shells';
import type { Buildings, ByKind, CellWalls } from './hive-state';

/** What a cell taken back changes beside the map. */
export interface Standing {
  readonly walls: CellWalls;
  readonly buildings: Buildings;
  readonly sites: Buildings;
  readonly buildUp: readonly string[];
  readonly buildingsLost: ByKind;
}

/** `record` without `key`. */
const without = <T>(record: Readonly<Record<string, T>>, key: string): Record<string, T> => Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));

/** `standing` once her husk takes `key` back, `cells` written in place: hers at `back` of its full hold, its walls gone, a building on it a site. */
export function takenBack(shell: Shell, cells: Record<string, Cell>, key: string, back: number, standing: Standing): Standing {
  cells[key] = { ...cells[key]!, side: 'shell', hold: D(fullShellHold(shell, key).toNumber() * back) };
  const walls = without(standing.walls, key);
  const kind = standing.buildings[key];
  if (kind === undefined) return { ...standing, walls };
  return {
    walls,
    buildings: without(standing.buildings, key),
    sites: { ...standing.sites, [key]: kind },
    buildUp: standing.buildUp.filter((k) => k !== key),
    buildingsLost: { ...standing.buildingsLost, [kind]: standing.buildingsLost[kind] + 1 },
  };
}
