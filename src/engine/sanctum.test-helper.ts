/** Test helpers: the first hive's ☿ and ♀ sanctums, reached and conquered. */
import { initialState, keyOf, type GameState, type Hex } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';
import { acted, all, conquered, edited, laid, passed, targeting } from './scenario.test-helper';


/** The first hive's sanctums (FIRST_SEED), and the ring-1 cell between each and the Heart. */
export const SANCTUM: Record<'Mercury' | 'Venus', { cell: Hex; inner: Hex }> = {
  Mercury: { cell: { q: -1, r: 2 }, inner: { q: 0, r: 1 } },
  Venus: { cell: { q: -2, r: 0 }, inner: { q: -1, r: 0 } },
};

/**
 * The first hive with the ring-1 cell inside `planet`'s sanctum conquered
 * and the sanctum's resistance lowered to 10, which no play does (`edited`).
 */
export function besideSanctum(planet: 'Mercury' | 'Venus', state: GameState = initialState()): GameState {
  const { cell, inner } = SANCTUM[planet];
  const at = state.hive.cells[keyOf(cell)]!;
  if (at.kind !== 'sealed' || at.sanctum !== planet) throw new Error(`no ${planet} sanctum at ${keyOf(cell)}`);
  const lowered = edited((s) => ({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(cell)]: { ...at, resistance: D(10) } } } }));
  return all(conquered(inner), lowered)(state);
}

/** Sol on the inner cell, targeting `planet`'s sanctum, focused long enough to conquer it, then ended and the Sol taken off. */
export function conquerSanctum(planet: 'Mercury' | 'Venus', state: GameState = initialState()): GameState {
  const { cell, inner } = SANCTUM[planet];
  const placed = all(laid({ [keyOf(inner)]: 'Sol' }), targeting(cell))(besideSanctum(planet, state));
  const focused = passed(1000)(startFocus(placed, 0, 90));
  return acted({ type: 'endFocus', at: 1_000_000 }, { type: 'remove', cell: inner, at: 0 })(focused);
}
