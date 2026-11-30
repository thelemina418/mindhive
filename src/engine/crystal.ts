/**
 * ♄'s crystals (07-citrinitas.md; mechanics-citrinitas.md, Kronos, Shabbathai): at
 * the end of each credited focus session, every cell holding a crystallising
 * glyph with qi passing through it becomes a crystal. Pure.
 */
import { gt } from './num';
import { CATALOGUE } from './catalogue';
import { hiveRates } from './routing';
import type { GameState } from './state';

/**
 * `state` with a crystal on each cell holding a Kronos or Shabbathai that the focus layout
 * passes qi through, the cells already crystals kept as they are. The very
 * same state when none is new.
 */
export function crystallise(state: GameState): GameState {
  const { hive } = state;
  const byCell = hiveRates(state).byCell;
  const have = new Set(hive.crystals);
  const fresh = Object.entries(hive.contents)
    .filter(([k, c]) => c.kind === 'glyph' && CATALOGUE[c.variety].crystallises && !have.has(k) && byCell[k] && gt(byCell[k].through, 0))
    .map(([k]) => k);
  return fresh.length ? { ...state, hive: { ...hive, crystals: [...hive.crystals, ...fresh] } } : state;
}
