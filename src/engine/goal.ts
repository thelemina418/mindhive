/**
 * The Goal (spec 03, The Goal): exactly one line, the first of a fixed
 * priority list that names something the player can see on the map. Later
 * chunks put their goals ahead of these. Pure.
 */
import { fallen } from './front';
import type { GameState } from './state';

/** Each goal, in priority order: the first whose test holds is the Goal. The last always holds. */
const GOALS: readonly (readonly [string, (state: GameState) => boolean])[] = [
  ["Take Lilith's heart", (s) => !fallen(s)],
  ['Lilith has fallen', () => true],
];

/** The one Goal line `state` shows. */
export function goal(state: GameState): string {
  return GOALS.find(([, holds]) => holds(state))![0];
}
