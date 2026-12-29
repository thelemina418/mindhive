/**
 * Flicker (spec 06, Settled; progression-map.md, Pacing law): a cell the hive
 * takes and loses back within 10 credited minutes. A stall is a calm line,
 * never a flicker: the pace runner counts it per attempt, and the target is
 * none. A breather credits no time, so across one the window has no width.
 */
import type { GameState } from '../engine/engine';

/** A cell lost back this many credited minutes or fewer after it was taken flickered. */
export const FLICKER_MINUTES = 10;

/** One flicker: the cell, and the credited hours it was taken and lost back at. */
export interface Flicker {
  readonly cell: string;
  readonly taken: number;
  readonly lost: number;
}

/** The cells the hive has taken and still holds, each with the credited second it was taken at. */
export type Taken = ReadonlyMap<string, number>;

/**
 * From one step, `before` to `after`: the cells taken still held (`taken`
 * with each cell the hive took in the step added, each it lost removed), and
 * each cell lost back within `FLICKER_MINUTES` of being taken. A swarm is no
 * loss: the step onto a new map (its seed) forgets every cell of the last, so
 * cells taken just before a fall aren't read as lost at it (#445).
 */
export function flickered(taken: Taken, before: GameState, after: GameState): { taken: Map<string, number>; flicker: Flicker[] } {
  if (after.map.seed !== before.map.seed) return { taken: new Map(), flicker: [] };
  const next = new Map(taken);
  const flicker: Flicker[] = [];
  for (const [cell, c] of Object.entries(after.map.cells)) {
    if (before.map.cells[cell]?.side === c.side) continue;
    if (c.side === 'hive') next.set(cell, after.credited);
    else {
      const at = next.get(cell);
      next.delete(cell);
      if (at !== undefined && after.credited - at <= FLICKER_MINUTES * 60) flicker.push({ cell, taken: at / 3600, lost: after.credited / 3600 });
    }
  }
  return { taken: next, flicker };
}
