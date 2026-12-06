/** The Inspector's lines for a clicked cell (spec 02, Ledger and Inspector). */
import { depthOf, HEART, LILITH_HEART, type GameState } from '../engine/engine';

/** Whose a cell is: the hive's, Lilith's, or one of the two hearts. */
function sideName(state: GameState, key: string): string {
  if (key === HEART) return 'The Heart';
  if (key === LILITH_HEART) return 'Lilith’s heart';
  return state.map.cells[key]?.side === 'hive' ? 'The hive' : 'Lilith';
}

/** A cell's first line: side · depth · deposit, the deposit left out of a ×1 cell. */
export function cellLine(state: GameState, key: string): string {
  const y = state.map.cells[key]?.yield ?? 1;
  return [sideName(state, key), `depth ${depthOf(key)}`, ...(y > 1 ? [`deposit ×${y}`] : [])].join(' · ');
}
