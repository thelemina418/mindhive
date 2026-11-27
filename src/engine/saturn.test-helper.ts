/** Test helpers: a hive with the ♄ sanctum mapped, and that sanctum reached. */
import { generateHive, hexOf, initialState, keyOf, neighbours, ring, TUNING, type CellKey, type GameState, type Hex, type Planet, type SwarmEntry } from './engine';
import { D } from './num';

/** The royal jelly a new hive needs paid, in all, to map the ♄ sanctum. */
export const SATURN_JELLY = D(TUNING.saturnJelly);

/** A history of `swarms` swarms that paid `jelly` royal jelly in all: the first paid it all. */
export const swarmsPaying = (jelly: number, swarms = 2): SwarmEntry[] =>
  Array.from({ length: swarms }, (_, i) => ({ kind: 'swarm', at: 0, jelly: D(i === 0 ? jelly : 0), swarms: i + 1 }));

/**
 * A hive of a game with ♂ and ♃ unsealed and `saturnJelly` royal jelly paid
 * (its third, after two swarms), made by editing the public state.
 */
export function saturnHive(): GameState {
  const s = initialState();
  const unsealed: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];
  return { ...s, swarms: 2, unsealed, history: swarmsPaying(TUNING.saturnJelly), hive: generateHive(s.seed, 2, unsealed, SATURN_JELLY) };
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
