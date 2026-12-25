/**
 * A cell's level (spec 09, Cells): how high each held cell is, what a level
 * gives and what the next one takes. A level has no top, and strengthens
 * whatever happens on the cell: the honey workers make there, the strike of
 * the soldiers on it, the wax laid on it. Under a building it strengthens
 * the building's caste too (`levers.ts`). Where the builders raise is
 * `builders.ts`'s. Pure.
 */
import { halvedBy } from './demon-rules';
import type { Cell } from './map';
import type { Shell } from './shells';
import { TUNING } from './tuning';
import type { CellLevels } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** A cell's level in `levels`: 0 where none is kept. */
export const levelIn = (levels: CellLevels, key: string): number => levels[key]?.level ?? 0;

/** The level a cell counts as, by its key (`countedOn`). */
export type Counted = (key: string) => number;

/** What each cell of `cells` counts as: its level, × `demons.focalor` where a Focalor stands near (spec 09, Demons). Every rule that reads what a level gives reads it here; what the next level takes, and where the builders go, read the level itself. */
export function countedOn(shell: Shell, cells: Cells, levels: CellLevels): Counted {
  const halved = halvedBy(shell, cells);
  return (key) => levelIn(levels, key) * (halved.has(key) ? TUNING.demons.focalor : 1);
}

/** What a cell counted at `level` multiplies whatever happens on it by: `cells.gives^level`. */
export const cellGives = (level: number): number => TUNING.cells.gives ** level;

/** The builders' work the level after `level` takes: `cells.work × cells.dearer^level`. */
export const cellWork = (level: number): number => TUNING.cells.work * TUNING.cells.dearer ** level;

/** The level a cell of `level` keeps once she takes it: half, rounded down (spec 09, Push back). */
export const levelKept = (level: number): number => Math.floor(level * TUNING.cells.kept);

/** Float error a level's work forgives, as a share of it. */
const SLACK = 1e-9;

/**
 * A cell at `level` with `work` done toward its next, once `more` is done
 * there: as many levels as the work covers rise at once, and what is left
 * counts toward the one after. The levels' work is a geometric run, so the
 * rise is worked out and never stepped, however many builders there are.
 */
export function workedOn(level: number, work: number, more: number): { level: number; work: number } {
  const done = work + more;
  const next = cellWork(level);
  if (done < next * (1 - SLACK)) return { level, work: done };
  const { dearer } = TUNING.cells;
  /** The work of the first `n` levels from here. */
  const run = (n: number): number => (next * (dearer ** n - 1)) / (dearer - 1);
  let n = Math.max(1, Math.floor(Math.log(1 + (done * (dearer - 1)) / next) / Math.log(dearer)));
  // The logarithm may fall a hair either side of a whole level.
  if (run(n + 1) <= done * (1 + SLACK)) n++;
  else if (n > 1 && run(n) > done * (1 + SLACK)) n--;
  return { level: level + n, work: Math.max(0, done - run(n)) };
}
