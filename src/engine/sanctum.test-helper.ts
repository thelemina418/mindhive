/** Test helpers: the first hive's ☿ and ♀ sanctums, reached and conquered. */
import { advance, apply, initialState, keyOf, type Action, type GameState, type Hex } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);

/** The first hive's sanctums (FIRST_SEED), and the ring-1 cell between each and the Heart. */
export const SANCTUM: Record<'Mercury' | 'Venus', { cell: Hex; inner: Hex }> = {
  Mercury: { cell: { q: -1, r: 2 }, inner: { q: 0, r: 1 } },
  Venus: { cell: { q: -2, r: 0 }, inner: { q: -1, r: 0 } },
};

/**
 * The first hive with the ring-1 cell inside `planet`'s sanctum already open
 * (as if conquered) and the sanctum's resistance lowered to 10, reached by
 * editing only the hive, as the paths tests do.
 */
export function besideSanctum(planet: 'Mercury' | 'Venus', state: GameState = initialState()): GameState {
  const { cell, inner } = SANCTUM[planet];
  const at = state.hive.cells[keyOf(cell)]!;
  if (at.kind !== 'sealed' || at.sanctum !== planet) throw new Error(`no ${planet} sanctum at ${keyOf(cell)}`);
  return {
    ...state,
    hive: {
      ...state.hive,
      cells: { ...state.hive.cells, [keyOf(inner)]: { kind: 'open' }, [keyOf(cell)]: { ...at, resistance: D(10) } },
      conquered: [...state.hive.conquered, keyOf(inner)],
    },
  };
}

/** Sol on the inner cell, targeting `planet`'s sanctum, focused long enough to conquer it, then ended and the Sol taken off. */
export function conquerSanctum(planet: 'Mercury' | 'Venus', state: GameState = initialState()): GameState {
  const { cell, inner } = SANCTUM[planet];
  const placed = run(
    besideSanctum(planet, state),
    { type: 'place', variety: 'Sol', cell: inner, at: 0 },
    { type: 'target', cell, at: 0 },
  );
  const focused = advance(startFocus(placed, 0, 90), 1000, 'focus');
  return run(focused, { type: 'endFocus', at: 1_000_000 }, { type: 'remove', cell: inner, at: 0 });
}
