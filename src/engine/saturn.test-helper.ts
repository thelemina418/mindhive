/** Test helpers: a hive with the ♄ sanctum mapped, and that sanctum reached. */
import { generateHive, hexOf, initialState, keyOf, neighbours, ring, type CellKey, type GameState, type Hex, type Planet } from './engine';

/** A hive of a game with ♂ and ♃ unsealed (its third, after two swarms), made by editing the public state. */
export function saturnHive(): GameState {
  const s = initialState();
  const unsealed: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];
  return { ...s, swarms: 2, unsealed, hive: generateHive(s.seed, 2, unsealed) };
}

/**
 * `state` with a path of open cells from the Heart to a ring-3 cell beside
 * the ♄ sanctum (as if conquered), by editing only the hive.
 */
export function besideSaturn(state: GameState = saturnHive()): { cell: Hex; state: GameState } {
  const cell = hexOf(state.hive.sanctums.Saturn!);
  const three = neighbours(cell).find((n) => ring(n) === 3)!;
  const two = neighbours(three).find((n) => ring(n) === 2)!;
  const one = neighbours(two).find((n) => ring(n) === 1)!;
  const opened: Record<CellKey, { kind: 'open' }> = Object.fromEntries([three, two, one].map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    cell,
    state: { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, ...opened }, conquered: [...state.hive.conquered, ...Object.keys(opened)] } },
  };
}
