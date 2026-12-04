/** Test helpers: a Citrinitas game, and its Supernals sanctum reached. */
import { generateHive, hexOf, keyOf, neighbours, ring, type GameState, type Hex, type Hive, type Planet } from './engine';
import { conquered, crossed, holding, scenario, swarmed, unsealed } from './scenario.test-helper';
import { TUNING } from './catalogue';
import { D } from './num';

/** The royal jelly a new hive needs paid, in all, to map the Supernals sanctum (it maps the ♄ sanctum too). */
export const ABYSS_JELLY = D(TUNING.abyssJelly);

export const ALL_UNSEALED: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/** A game with ♄ unsealed and `abyssJelly` paid, in a hive founded in Citrinitas (radius 4, after three swarms) with the Supernals mapped, standing in for that play (`swarmed`). */
export const citrinitasState = (): GameState => scenario(unsealed(...ALL_UNSEALED), swarmed(3, TUNING.abyssJelly));

/** A hive founded in Rubedo from `seed` (radius 5), after `swarms` swarms, with every planet unsealed and `abyssJelly` paid. */
export const rubedoHive = (seed: number, swarms = 7): Hive => generateHive(seed, swarms, ALL_UNSEALED, ABYSS_JELLY, true);

/** A game in Rubedo, in a hive founded with the Abyss crossed (radius 5, after seven swarms), standing in for that play. */
export const rubedoState = (): GameState => scenario(unsealed(...ALL_UNSEALED), crossed(), swarmed(7, TUNING.abyssJelly));

/** `state` with its six planetary shells conquered (`conquered`), so the Abyss is not gated (#47). */
export const shellsDown = (state: GameState): GameState => conquered(...Object.values(state.hive.shells).map((k) => hexOf(k!)))(state);

/**
 * `state` with its planetary shells conquered and a path of cells from the
 * Heart to a ring-4 cell beside the Supernals sanctum conquered after them
 * (`conquered`), so the sanctum can be targeted.
 */
export function besideSupernals(from: GameState = citrinitasState()): { cell: Hex; path: Hex[]; state: GameState } {
  const state = shellsDown(from);
  const cell = hexOf(state.hive.sanctums.Supernals!);
  const path: Hex[] = [neighbours(cell).find((n) => ring(n) === 4)!];
  while (ring(path[path.length - 1]!) > 1) path.push(neighbours(path[path.length - 1]!).find((n) => ring(n) === ring(path[path.length - 1]!) - 1)!);
  return { cell, path, state: conquered(...path.filter((c) => state.hive.cells[keyOf(c)]?.kind === 'sealed'))(state) };
}

/** `state` with its Supernals sanctum holding `share` of its resistance as absorbed (`holding`). */
export const holdingSupernals = (state: GameState, share: number): GameState => holding(hexOf(state.hive.sanctums.Supernals!), share)(state);
