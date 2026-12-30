/**
 * The Goal (spec 03, The Goal): exactly one line, the first of a fixed
 * priority list that names something the player can see on the map. Later
 * chunks put their goals ahead of these. Pure.
 */
import { toBanish, within } from './shell-words';
import { fallen } from './front';
import { depositReadout } from './honey-readout';
import { shellById, shellOf } from './shells';
import { atTheEnd } from './ladder';
import { marked } from './swarm';
import type { GameState } from './state';

/** Whether a shell has ever fallen: the comb's line teaches only the first attempts, before any swarm clears the combs (#325). */
const anyFallen = (s: GameState): boolean => s.ladder.defeats.length > 0;

/** Whether the hive holds a deposit: a cell of yield above 1, which the comb's line can name on the map. */
const depositHeld = (s: GameState): boolean => Object.values(s.map.cells).some((c) => c.side === 'hive' && c.yield > 1);

/** Whether a held deposit has a comb raised (spec 04, Combs): read with the map, so losing that ground brings the goal back. */
const combRaised = (s: GameState): boolean => Object.entries(s.combs).some(([key, level]) => level > 0 && s.map.cells[key]?.side === 'hive');

/** Whether a comb may be raised now, and the honey is the better for it at once: with ground short of workers it is not, for a comb is paid in them. */
const combPays = (s: GameState): boolean => s.session.mode === 'tending' && depositReadout(s).some(({ best }) => best.may && best.gain > 0);

/** The line naming the shell attempted. */
const banish = (s: GameState): string => toBanish(shellOf(s));

/**
 * Each goal, its line and its test, in priority order: the first whose test
 * holds is the Goal. The last always holds. The comb's line waits for a
 * deposit held to raise it on, which keeps a new game's first Goal `Pass
 * the Gate` (spec 06, The first Goal) until the hive takes its
 * court's, and for the honey to gain by it (#681). It shows only until the
 * first shell ever falls (#325).
 */
const GOALS: readonly (readonly [(state: GameState) => string, (state: GameState) => boolean])[] = [
  [() => 'Raise a comb on a deposit', (s) => !anyFallen(s) && depositHeld(s) && !combRaised(s) && !fallen(s) && combPays(s)],
  [banish, (s) => !fallen(s)],
  // Once the shell has fallen, the hive waits for the player (#577): the swarm leads on to the next (spec 06, Goal lines).
  // Early access's end (#630): nothing is open past this one, so where to is the player's to choose.
  [() => 'Choose a hollow', atTheEnd],
  [(s) => `Swarm to ${within(shellById(marked(s)))}`, () => true],
];

/** The one Goal line `state` shows. */
export function goal(state: GameState): string {
  return GOALS.find(([, holds]) => holds(state))![0](state);
}
