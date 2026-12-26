/**
 * The plain player between shells (spec 06, Between shells: The plain
 * player): it never sets the mark, so it always swarms to the highest open
 * shell, by itself but for the first swarm of all, which it takes by hand in
 * the first tending after (#503); it completes none and takes no vow. In
 * every tending, before its honey purchases, it buys the cheapest Queen
 * power whenever the jelly covers one, in the order of `POWER_ORDER` (spec
 * 09, The plain player). Every step goes through `apply` (`act`).
 */
import { queenReadout, type GameState, type Planet, type ShellId } from '../engine/engine';
import { act } from './cycle';

/** Where buying left the game, and the Queen powers bought, in order. */
export interface Bought {
  readonly state: GameState;
  readonly bought: readonly Planet[];
}

/** The order the plain player takes powers of one price in: ♀, ☉, ☽, ♂, ♃, ♄, ☿. */
export const POWER_ORDER: readonly Planet[] = ['Venus', 'Sun', 'Moon', 'Mars', 'Jupiter', 'Saturn', 'Mercury'];

/**
 * Buys the cheapest affordable Queen power (`queenReadout`), again and again
 * until none is affordable; a tie goes to the first in `POWER_ORDER`.
 */
export function buyPowers(state: GameState, at: number): Bought {
  const bought: Planet[] = [];
  for (;;) {
    const [cheapest] = queenReadout(state)
      .filter((p) => p.affordable)
      .sort((a, b) => a.price - b.price || POWER_ORDER.indexOf(a.planet) - POWER_ORDER.indexOf(b.planet));
    if (!cheapest) return { state, bought };
    state = act(state, { type: 'buyPower', power: cheapest.planet, at });
    bought.push(cheapest.planet);
  }
}

/** The farming check's way back (spec 06, Pace runner): from tending on the shell the hive swarmed to, `shell` marked by hand and swarmed to, abandoning the new attempt. */
export const retake = (state: GameState, at: number, shell: ShellId): GameState => act(act(state, { type: 'mark', shell, at }), { type: 'swarm', at });
