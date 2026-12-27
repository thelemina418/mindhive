/**
 * The Goal (spec 03, The Goal): exactly one line, the first of a fixed
 * priority list that names something the player can see on the map. Later
 * chunks put their goals ahead of these. Pure.
 */
import { toBanish } from './shell-words';
import { fallen } from './front';
import { shellOf } from './shells';
import { marked } from './swarm';
import type { GameState } from './state';

/** Whether a shell has ever fallen: the comb's line teaches only the first attempts, before any swarm clears the combs (#325). */
const anyFallen = (s: GameState): boolean => s.ladder.defeats.length > 0;

/** Whether the hive holds a deposit: a cell of yield above 1, which the comb's line can name on the map. */
const depositHeld = (s: GameState): boolean => Object.values(s.map.cells).some((c) => c.side === 'hive' && c.yield > 1);

/** Whether a held deposit has a comb raised (spec 04, Combs): read with the map, so losing that ground brings the goal back. */
const combRaised = (s: GameState): boolean => Object.entries(s.combs).some(([key, level]) => level > 0 && s.map.cells[key]?.side === 'hive');

/** The line naming the shell attempted. */
const banish = (s: GameState): string => toBanish(shellOf(s));

/**
 * Each goal, its line and its test, in priority order: the first whose test
 * holds is the Goal. The last always holds. The comb's line waits for a
 * deposit held to raise it on, which keeps a new game's first Goal `Pass
 * the gate` (spec 06, The first Goal) until the hive takes its
 * court's. It shows only until the first shell ever falls (#325).
 */
const GOALS: readonly (readonly [(state: GameState) => string, (state: GameState) => boolean])[] = [
  [() => 'Raise a comb on a deposit', (s) => !anyFallen(s) && depositHeld(s) && !combRaised(s) && !fallen(s)],
  [banish, (s) => !fallen(s)],
  // Fallen with a shell marked, the hive waits only for the player: the first swarm is by hand (#503).
  [() => 'Swarm', (s) => marked(s) !== null],
  // Fallen with no shell marked, the hive plays on to its completion (spec 06, Between shells): its every cell, until none of the shell's is left.
  [(s) => `Take every cell of ${shellOf(s).name}`, (s) => Object.values(s.map.cells).some((c) => c.side === 'shell')],
  // Once the shell has fallen, or been completed: the swarm leads on to the next (spec 06, Goal lines).
  [() => 'Swarm', () => true],
];

/** The one Goal line `state` shows. */
export function goal(state: GameState): string {
  return GOALS.find(([, holds]) => holds(state))![0](state);
}
