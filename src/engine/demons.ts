/**
 * Demons (spec 02, Demons; GLOSSARY.md, Demon): cells of the shell's with something
 * of their own, standing on its formation's demon sites, the first few of
 * which the first Aeon fills. A demon acts while its cell is the shell's: Malphas
 * holds harder (in `fullShellHold`), Bael leaves one soldier a place at
 * each edge into it, Buer quickens the recovery of the shell's cells beside it.
 * Pure.
 */
import { neighbours, type Cell } from './map';
import { TUNING } from './tuning';
import type { DemonKind, DemonSite } from './formation';
import type { Shell } from './shells';

export type { DemonKind, DemonSite };

type Cells = Readonly<Record<string, Cell>>;

/** Each shell's standing demons, read once from its formation. */
const STANDING = new WeakMap<Shell, Readonly<Record<string, DemonKind>>>();

/** A formation's demon sites, in order: none on a formation that has none. */
export const demonSites = (shell: Shell): readonly DemonSite[] => shell.formation.demons ?? [];

/** How many of the shell's demon sites the first Aeon fills: `filled`, or every one. */
export const demonsFilled = (shell: Shell): number => Math.min(shell.formation.filled ?? Infinity, demonSites(shell).length);

/** The shell's demons, by cell: the first Aeon's fill of its sites, none on a formation that has none. */
export function demonsOf(shell: Shell): Readonly<Record<string, DemonKind>> {
  const known = STANDING.get(shell);
  if (known !== undefined) return known;
  const out = Object.fromEntries(demonSites(shell).slice(0, demonsFilled(shell)).map((d) => [d.cell, d.kind]));
  STANDING.set(shell, out);
  return out;
}

/** The demon standing on `key` in `cells`: its formation's, while the cell is the shell's; null otherwise. */
export const demonAt = (shell: Shell, cells: Cells, key: string): DemonKind | null => (cells[key]?.side === 'shell' ? (demonsOf(shell)[key] ?? null) : null);

/** How many soldiers strike in full across each edge into the shell's cell `key`: `demons.bael` into a Bael, else `places.soldiers`. The rest there crowd. */
export const edgePlaces = (shell: Shell, cells: Cells, key: string): number => (demonAt(shell, cells, key) === 'bael' ? TUNING.demons.bael : TUNING.places.soldiers);

/** What a Buer beside the shell's cell `key` makes of its recovery: × `demons.buer` while one stands beside it, else × 1. Two don't stack, and it never mends itself. */
export const buerOf = (shell: Shell, cells: Cells, key: string): number => (neighbours(shell, key).some((n) => demonAt(shell, cells, n) === 'buer') ? TUNING.demons.buer : 1);
