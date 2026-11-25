/** Test helpers: a Citrinitas game, and its Supernals sanctum reached. */
import { generateHive, hexOf, initialState, keyOf, neighbours, ring, type CellKey, type GameState, type Hex, type Planet } from './engine';
import { SATURN_JELLY, swarmsPaying } from './saturn.test-helper';

export const ALL_UNSEALED: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/** A game with ♄ unsealed, in its first hive founded in Citrinitas (radius 4, after three swarms), made by editing the public state. */
export function citrinitasState(): GameState {
  const s = initialState();
  return { ...s, swarms: 3, unsealed: ALL_UNSEALED, history: swarmsPaying(500, 3), hive: generateHive(s.seed, 3, ALL_UNSEALED, SATURN_JELLY) };
}

/**
 * `state` with a path of open cells from the Heart to a ring-4 cell beside
 * the Supernals sanctum (as if conquered), by editing only the hive.
 */
export function besideSupernals(state: GameState = citrinitasState()): { cell: Hex; path: Hex[]; state: GameState } {
  const cell = hexOf(state.hive.sanctums.Supernals!);
  const path: Hex[] = [neighbours(cell).find((n) => ring(n) === 4)!];
  while (ring(path[path.length - 1]!) > 1) path.push(neighbours(path[path.length - 1]!).find((n) => ring(n) === ring(path[path.length - 1]!) - 1)!);
  const opened: Record<CellKey, { kind: 'open' }> = Object.fromEntries(path.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    cell,
    path,
    state: { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, ...opened }, conquered: [...state.hive.conquered, ...Object.keys(opened)] } },
  };
}
