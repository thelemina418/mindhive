/**
 * Demons that come back (spec 09, Made exact: one vow; #623): the vow's last
 * rule. A demon whose cell the hive takes is gone for `vows.returns` seconds.
 * If the hive holds every cell beside it by then, it is gone for good; if
 * not, its cell is the shell's again, at full hold. Kept in the hive's
 * `returning`, by cell. Pure.
 */
import { byKey } from './front';
import { heartOf, neighbours, type Cell } from './map';
import { demonsOf } from './demons';
import type { Shell } from './shells';
import { TUNING } from './tuning';
import { vowHas } from './vows';
import type { GameState } from './state';

/** The seconds before each fallen demon comes back, by its cell. */
export type Returning = Readonly<Record<string, number>>;

/** Whether the hive holds every cell beside `key`, so a demon that fell there stays gone. */
export const heldRound = (shell: Shell, cells: Readonly<Record<string, Cell>>, key: string): boolean => neighbours(shell, key).every((n) => cells[n]?.side !== 'shell');

/** `returning` with a count begun for each demon among the cells `taken`; as it is without the vow's rule. */
export function countedBack(shell: Shell, returning: Returning, taken: ReadonlySet<string>): Returning {
  if (!vowHas(shell.vow, 'returns')) return returning;
  const fell = [...taken].filter((key) => demonsOf(shell)[key] !== undefined && key !== heartOf(shell));
  return fell.length === 0 ? returning : { ...returning, ...Object.fromEntries(fell.map((key) => [key, TUNING.vows.returns])) };
}

/** `returning` a second on, and the cells whose demon comes back now: those counted out with a cell of the shell's beside them. A cell a husk has taken back already is counted no more. */
export function sentBack(shell: Shell, cells: Readonly<Record<string, Cell>>, returning: Returning): { readonly returning: Returning; readonly back: readonly string[] } {
  const left = Object.entries(returning).filter(([key]) => cells[key]?.side === 'hive').map(([key, s]) => [key, s - 1] as const);
  const due = left.filter(([, s]) => s <= 0).map(([key]) => key);
  return { returning: Object.fromEntries(left.filter(([, s]) => s > 0)), back: due.filter((key) => !heldRound(shell, cells, key)).sort(byKey) };
}

/** The seconds before a demon comes back to `key`, and whether the ground held round it would keep it gone as things stand; null where none is to. */
export function returnsTo(shell: Shell, state: Pick<GameState, 'map' | 'hive'>, key: string): { readonly left: number; readonly kept: boolean } | null {
  const left = state.hive.returning[key];
  return left === undefined ? null : { left, kept: heldRound(shell, state.map.cells, key) };
}
