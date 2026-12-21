/**
 * Her cells as a play works on them (`play.ts`): the front and every cell
 * of hers short of its full hold, with holds as plain numbers within a play,
 * and their worked holds written back to the map. Split from play.ts for its
 * length.
 */
import { D } from './num';
import { shellRecovery } from './front';
import { fullShellHold, type Cell } from './map';
import type { Shell } from './shells';
import type { Vows } from './state';

/** A shell cell the steps work on: on the front, or short of its full hold, with its recovery before harrying. Holds are plain numbers within a play. */
export interface ShellCell {
  readonly key: string;
  readonly full: number;
  readonly recovery: number;
  hold: number;
}

/** The shell cells a play works on: the front, and every shell cell recovering, at the recovery a Buer beside it and `vows` leave it, ÷ `slower` there (Apertum's and ☿'s talismans, `Sway`). */
export function shellCells(shell: Shell, cells: Readonly<Record<string, Cell>>, front: readonly string[], vows: Vows, slower: (key: string) => number): ShellCell[] {
  const onFront = new Set(front);
  const out: ShellCell[] = [];
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    const full = fullShellHold(shell, key).toNumber();
    const hold = cell.hold.toNumber();
    if (onFront.has(key) || hold < full) out.push({ key, full, recovery: shellRecovery(shell, cells, key, vows, slower(key)), hold });
  }
  return out;
}

/** `cells` with the worked holds written back, where they moved and the cell is still hers. */
export function writeBack(cells: Record<string, Cell>, shell: readonly ShellCell[]): void {
  for (const c of shell) {
    const cell = cells[c.key]!;
    if (cell.side === 'shell' && cell.hold.toNumber() !== c.hold) cells[c.key] = { ...cell, hold: D(c.hold) };
  }
}
