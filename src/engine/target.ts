/**
 * Targeting (04-conquest.md, Targeting and diversion): which qliphah the
 * hive's bordering glyphs divert qi into. Pure; the caller checks the mode.
 */
import { keyOf, neighbours, ring, type Hex, type Hive } from './hive';

/** Whether `cell` borders the hive: an open cell or the Heart lies beside it. */
const bordersHive = (hive: Hive, cell: Hex): boolean =>
  neighbours(cell).some((n) => {
    const kind = hive.cells[keyOf(n)]?.kind;
    return ring(n) <= hive.maxRadius && (kind === 'open' || kind === 'heart');
  });

/** Whether `cell` may be targeted: a qliphah within the arc's radius, bordering the hive. */
export function isTargetable(hive: Hive, cell: Hex): boolean {
  return ring(cell) <= hive.maxRadius && hive.cells[keyOf(cell)]?.kind === 'sealed' && bordersHive(hive, cell);
}

/** Makes `cell` the target, replacing any other. Unchanged when it cannot be targeted or already is. */
export function setTarget(hive: Hive, cell: Hex): Hive {
  if (!isTargetable(hive, cell) || (hive.target && keyOf(hive.target) === keyOf(cell))) return hive;
  return { ...hive, target: cell };
}

/** Clears the target. Unchanged when there is none. */
export const clearTarget = (hive: Hive): Hive => (hive.target ? { ...hive, target: null } : hive);
