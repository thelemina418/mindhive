/** Test helpers: a Citrinitas game, and its Supernals sanctum reached. */
import { generateHive, hexOf, initialState, keyOf, neighbours, ring, type CellKey, type GameState, type Hex, type Hive, type Planet } from './engine';
import { swarmsPaying } from './saturn.test-helper';
import { TUNING } from './catalogue';
import { D, mul } from './num';

/** The royal jelly a new hive needs paid, in all, to map the Supernals sanctum (it maps the ♄ sanctum too). */
export const ABYSS_JELLY = D(TUNING.abyssJelly);

export const ALL_UNSEALED: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/** A game with ♄ unsealed and `abyssJelly` paid, in a hive founded in Citrinitas (radius 4, after three swarms) with the Supernals mapped, made by editing the public state. */
export function citrinitasState(): GameState {
  const s = initialState();
  return { ...s, swarms: 3, unsealed: ALL_UNSEALED, history: swarmsPaying(TUNING.abyssJelly, 3), hive: generateHive(s.seed, 3, ALL_UNSEALED, ABYSS_JELLY) };
}

/** A hive founded in Rubedo from `seed` (radius 5), after `swarms` swarms, with every planet unsealed and `abyssJelly` paid. */
export const rubedoHive = (seed: number, swarms = 7): Hive => generateHive(seed, swarms, ALL_UNSEALED, ABYSS_JELLY, true);

/** A game in Rubedo, in a hive founded with the Abyss crossed, made by editing the public state. */
export function rubedoState(): GameState {
  const s = citrinitasState();
  return { ...s, swarms: 7, abyssCrossed: true, hive: rubedoHive(s.seed) };
}

/** `state` with its six planetary shells conquered, so the Abyss is not gated (#47), by editing only the hive. */
export function shellsDown(state: GameState): GameState {
  const opened: Record<CellKey, { kind: 'open' }> = Object.fromEntries(Object.values(state.hive.shells).map((k) => [k!, { kind: 'open' } as const]));
  return { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, ...opened }, conquered: [...state.hive.conquered, ...Object.keys(opened)] } };
}

/**
 * `state` with a path of open cells from the Heart to a ring-4 cell beside
 * the Supernals sanctum (as if conquered) and its planetary shells conquered,
 * so the sanctum can be targeted, by editing only the hive.
 */
export function besideSupernals(from: GameState = citrinitasState()): { cell: Hex; path: Hex[]; state: GameState } {
  const state = shellsDown(from);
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

/** `state` with its Supernals sanctum holding `share` of its resistance as absorbed, by editing only `absorbed`. */
export function holdingSupernals(state: GameState, share: number): GameState {
  const site = state.hive.sanctums.Supernals!;
  const at = state.hive.cells[site]!;
  if (at.kind !== 'sealed') throw new Error('the Supernals sanctum must be sealed');
  return { ...state, absorbed: { ...state.absorbed, [site]: mul(at.resistance, share) } };
}
