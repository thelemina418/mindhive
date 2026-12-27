/**
 * A cell the shell's husk takes back (spec 09, Push back; Lost ground): the shell's again
 * at part of its full hold, its wax gone, with half its levels (kept beside
 * the map) and its Work gone. Pure but for the cells,
 * which `play` steps in place.
 */
import { D } from './num';
import { fullShellHold, type Cell } from './map';
import type { Shell } from './shells';
import { levelIn, levelKept } from './cell-levels';
import type { CellLevels, CellWax, Groundworks } from './state';

/** The wax, levels and Works kept beside the map. */
export interface Kept {
  readonly wax: CellWax;
  readonly levels: CellLevels;
  readonly groundworks: Groundworks;
}

/** `kept` once the shell's husk takes `key` back, `cells` written in place: the shell's at `back` of its full hold, its wax and its Work gone and half its levels, and the work toward its next, with them. */
export function takenBack(shell: Shell, cells: Record<string, Cell>, key: string, back: number, { wax, levels, groundworks }: Kept): Kept {
  cells[key] = { ...cells[key]!, side: 'shell', hold: D(fullShellHold(shell, key).toNumber() * back) };
  const others = <T>(of: Readonly<Record<string, T>>): Record<string, T> => Object.fromEntries(Object.entries(of).filter(([k]) => k !== key));
  return {
    wax: others(wax),
    groundworks: groundworks[key] === undefined ? groundworks : others(groundworks),
    levels: levels[key] === undefined ? levels : { ...levels, [key]: { level: levelKept(levelIn(levels, key)), work: 0 } },
  };
}
