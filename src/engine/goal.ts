/**
 * The Goal (spec 03, The Goal): exactly one line, the first of a fixed
 * priority list that names something the player can see on the map. Later
 * chunks put their goals ahead of these. Pure.
 */
import { showsBuildings } from './buildings';
import { fallen } from './front';
import { shellOf } from './shells';
import { inBivouac, type GameState } from './state';

/** Whether a shell has ever fallen: the comb's line teaches only the first attempts, before any swarm clears the buildings (#325). */
const anyFallen = (s: GameState): boolean => s.ladder.defeats.length > 0;

/** Whether the hive holds a deposit: a cell of yield above 1, which the comb's line can name on the map. */
const depositHeld = (s: GameState): boolean => Object.values(s.map.cells).some((c) => c.side === 'hive' && c.yield > 1);

/** Whether a comb stands on a deposit: a held cell of yield above 1. Derived from the map, so losing that ground brings the goal back; a comb site does not count. */
const combOnDeposit = (s: GameState): boolean => Object.entries(s.buildings).some(([key, kind]) => kind === 'comb' && (s.map.cells[key]?.yield ?? 1) > 1);

/** The line naming the heart of the shell attempted, or in the bivouac the one chosen. */
const takeHeart = (s: GameState): string => `Take ${shellOf(s).name}'s heart`;

/**
 * Each goal, its line and its test, in priority order: the first whose test
 * holds is the Goal. The last always holds. The comb's line waits for the
 * buildings panel (#305) and for a deposit held to place it on: the free
 * point shows the panel from a new game, so the held deposit is what keeps a
 * new game's first Goal `Take Propylaia's heart` (spec 06, The first Goal)
 * until the hive takes her court's. It shows only until the first shell ever
 * falls (#325).
 */
const GOALS: readonly (readonly [(state: GameState) => string, (state: GameState) => boolean])[] = [
  // In the bivouac: the chosen shell, which `ladder.shell` names there.
  [takeHeart, inBivouac],
  [() => 'Place a comb on a deposit', (s) => !anyFallen(s) && showsBuildings(s) && depositHeld(s) && !combOnDeposit(s) && !fallen(s)],
  [takeHeart, (s) => !fallen(s)],
  // Once the shell has fallen: the swarm leads on to the next (spec 06, Goal lines).
  [() => 'Swarm', () => true],
];

/** The one Goal line `state` shows. */
export function goal(state: GameState): string {
  return GOALS.find(([, holds]) => holds(state))![0](state);
}
