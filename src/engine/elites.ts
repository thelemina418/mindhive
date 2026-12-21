/**
 * Elites (spec 02, The tended hive, Elites; GLOSSARY.md, Elite): cells of
 * hers with something of their own, fixed on her formation as a fixed
 * deposit is. An elite acts while its cell is hers: stout holds harder (in
 * `fullShellHold`), close lets fewer soldiers strike across each edge into
 * it, mending quickens the recovery of her cells beside it. Pure.
 */
import { neighbours, type Cell } from './map';
import { TUNING } from './tuning';
import type { EliteKind } from './formation';
import type { Shell } from './shells';

export type { EliteKind };

type Cells = Readonly<Record<string, Cell>>;

/** Her formation's elites, by cell: none on a formation that places none. */
export const elitesOf = (shell: Shell): Readonly<Record<string, EliteKind>> => shell.formation.elites ?? {};

/** The elite standing on `key` in `cells`: her formation's, while the cell is hers; null otherwise. */
export const eliteAt = (shell: Shell, cells: Cells, key: string): EliteKind | null => (cells[key]?.side === 'shell' ? (elitesOf(shell)[key] ?? null) : null);

/** How many soldiers may strike across each edge into her cell `key`: `elites.close` into a close cell, else `castes.perEdge`, and `more` besides (Fortitudo's, spec 06, The spheres' virtues). */
export const edgeCap = (shell: Shell, cells: Cells, key: string, more = 0): number => (eliteAt(shell, cells, key) === 'close' ? TUNING.elites.close : TUNING.castes.perEdge) + more;

/** What a mending elite beside her cell `key` makes of its recovery: × `elites.mending` while one stands beside it, else × 1. It never mends itself. */
export const mendingOf = (shell: Shell, cells: Cells, key: string): number => (neighbours(shell, key).some((n) => eliteAt(shell, cells, n) === 'mending') ? TUNING.elites.mending : 1);
