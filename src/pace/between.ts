/**
 * The plain player between shells (spec 06, Between shells: The plain
 * player): it never sets the scout, so it always swarms by itself to the
 * highest open shell and never completes one, and takes no vow. In every
 * tending, before its honey purchases, it buys the cheapest Queen power
 * whenever the jelly covers one. Every step goes through `apply` (`act`).
 */
import { queenReadout, type GameState, type QueenPower, type ShellId } from '../engine/engine';
import { act } from './cycle';

/** Where buying left the game, and the Queen powers bought, in order. */
export interface Bought {
  readonly state: GameState;
  readonly bought: readonly QueenPower[];
}

/**
 * Buys the cheapest affordable Queen power (`queenReadout`), again and again
 * until none is affordable; a tie goes to the first in the readout's order
 * (the sort is stable).
 */
export function buyPowers(state: GameState, at: number): Bought {
  const bought: QueenPower[] = [];
  for (;;) {
    const [cheapest] = queenReadout(state)
      .filter((p) => p.affordable)
      .sort((a, b) => a.price - b.price);
    if (!cheapest) return { state, bought };
    state = act(state, { type: 'buyPower', power: cheapest.power, at });
    bought.push(cheapest.power);
  }
}

/** The farming check's way back (spec 06, Pace runner): from tending on the shell the hive swarmed to, `shell` scouted by hand and swarmed to, abandoning the new attempt. */
export const retake = (state: GameState, at: number, shell: ShellId): GameState => act(act(state, { type: 'scout', shell, at }), { type: 'swarm', at });
