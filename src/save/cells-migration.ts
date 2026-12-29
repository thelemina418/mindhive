/**
 * Version 38 of the save (spec 09, Cells; #476): cells rise without end,
 * bees past their places crowd, and warmth is gone. Apart from
 * `migrations.ts` for its length. What doesn't fit is passed on for the
 * shape check to reject.
 */
import { cellWork } from '../engine/engine';
import { isPlain } from './shape';

/** The Grimoire's entry version 38 takes out. */
const WARMTH = 'Warmth';

/** The builders' work each level took at version 37, from level 1: a cell at the third had no next. */
const OLD_WORK = [150, 600, 2400] as const;

/** A cell's level as it was, its work toward the next the same share of what the next takes now. */
function rescaled(cell: unknown): unknown {
  if (!isPlain(cell) || typeof cell.level !== 'number' || typeof cell.work !== 'number') return cell;
  const need = OLD_WORK[cell.level];
  return { ...cell, work: need === undefined ? 0 : Math.min(1, cell.work / need) * cellWork(cell.level) };
}

/**
 * A version 37 state at version 38. Every cell keeps its level and the share
 * of the next that was built, and every comb its level, though it asks and
 * gives by the new numbers; the builders' priority is the
 * deposits, version 38's default, as the old saves played; and the entry on
 * warmth, read or not, is gone. Nothing else is touched: the hive plays on
 * where it stood.
 */
export function withCells(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { levels, orders, grimoire } = state;
  return {
    ...state,
    levels: isPlain(levels) ? Object.fromEntries(Object.entries(levels).map(([key, cell]) => [key, rescaled(cell)])) : levels,
    orders: isPlain(orders) ? { priority: 'deposits', ...orders } : orders,
    grimoire: isPlain(grimoire) && Array.isArray(grimoire.seen) ? { ...grimoire, seen: grimoire.seen.filter((c) => c !== WARMTH) } : grimoire,
  };
}
