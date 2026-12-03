/** Test helpers: a hive with the ♄ sanctum mapped, and that sanctum reached. */
import { hexOf, keyOf, neighbours, ring, TUNING, type GameState, type Hex, type SwarmEntry } from './engine';
import { conquered, scenario, swarmed, unsealed } from './scenario.test-helper';
import { D } from './num';

/** The royal jelly a new hive needs paid, in all, to map the ♄ sanctum. */
export const SATURN_JELLY = D(TUNING.saturnJelly);

/** A history of `swarms` swarms that paid `jelly` royal jelly in all: the first paid it all. */
export const swarmsPaying = (jelly: number, swarms = 2): SwarmEntry[] =>
  Array.from({ length: swarms }, (_, i) => ({ kind: 'swarm', at: 0, jelly: D(i === 0 ? jelly : 0), swarms: i + 1 }));

/**
 * A hive of a game with ♂ and ♃ unsealed and `saturnJelly` royal jelly paid
 * (its third, after two swarms), standing in for that play (`swarmed`).
 */
export const saturnHive = (): GameState => scenario(unsealed('Mercury', 'Venus', 'Mars', 'Jupiter'), swarmed(2, TUNING.saturnJelly));

/**
 * `state` with a path of cells from the Heart to a ring-3 cell beside the ♄
 * sanctum conquered (`conquered`; those already open stay so), so the sanctum can be targeted.
 */
export function besideSaturn(state: GameState = saturnHive()): { cell: Hex; state: GameState } {
  const cell = hexOf(state.hive.sanctums.Saturn!);
  const three = neighbours(cell).find((n) => ring(n) === 3)!;
  const two = neighbours(three).find((n) => ring(n) === 2)!;
  const one = neighbours(two).find((n) => ring(n) === 1)!;
  return { cell, state: conquered(...[three, two, one].filter((c) => state.hive.cells[keyOf(c)]?.kind === 'sealed'))(state) };
}
