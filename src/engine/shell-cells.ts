/**
 * The shell's cells as a play works on them (`play.ts`): the front, what melissae reach, and every cell
 * of the shell's short of its full hold, with holds as plain numbers within a play,
 * and their worked holds written back to the map. Split from play.ts for its
 * length.
 */
import { D } from './num';
import { shellRecovery } from './front';
import { fullShellHold, type Cell } from './map';
import type { Shell } from './shells';
import type { Vows } from './state';

/** A shell cell the steps work on: on the front, in reach of the melissae, or short of its full hold, with its recovery. Holds are plain numbers within a play; at 0 it is open, and recovers nothing. */
export interface ShellCell {
  readonly key: string;
  readonly full: number;
  readonly recovery: number;
  hold: number;
}

/** The shell cells a play works on: those of `reached` (the front, and the deeper cells melissae reach), and every shell cell short of its full hold, at the recovery a Buer beside it and `vows` leave it, ÷ `expansion` (Apertum's), × what `heals` lets it (a Hero's). */
export function shellCells(shell: Shell, cells: Readonly<Record<string, Cell>>, reached: readonly string[], vows: Vows, expansion: number, heals: (key: string) => number = () => 1): ShellCell[] {
  const inReach = new Set(reached);
  const out: ShellCell[] = [];
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    const full = fullShellHold(shell, key).toNumber();
    const hold = cell.hold.toNumber();
    if (inReach.has(key) || hold < full) out.push({ key, full, recovery: shellRecovery(shell, cells, key, vows, expansion) * heals(key), hold });
  }
  return out;
}

/** `cells` with the worked holds written back, where they moved and the cell is still the shell's. */
export function writeBack(cells: Record<string, Cell>, shell: readonly ShellCell[]): void {
  for (const c of shell) {
    const cell = cells[c.key]!;
    if (cell.side === 'shell' && cell.hold.toNumber() !== c.hold) cells[c.key] = { ...cell, hold: D(c.hold) };
  }
}
