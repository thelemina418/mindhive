/**
 * The plain player between attempts (spec 06, Pace runner): in the tending
 * after a shell falls it swarms, chooses the next shell up in the bivouac,
 * takes no vows, buys Queen powers cheapest first until none is affordable,
 * and leaves. Every step goes through `apply` (`act`).
 */
import { nextUp, queenReadout, type GameState, type QueenPower, type ShellId } from '../engine/engine';
import { act } from './cycle';

/** Where the bivouac left the game, and the Queen powers bought in it, in order. */
export interface Bivouacked {
  readonly state: GameState;
  readonly bought: readonly QueenPower[];
}

/**
 * Buys the cheapest affordable Queen power (`queenReadout`), again and again
 * until none is affordable; a tie goes to the first in the readout's order
 * (the sort is stable).
 */
function buyPowers(state: GameState, at: number): Bivouacked {
  const bought: QueenPower[] = [];
  for (;;) {
    const [cheapest] = queenReadout(state)
      .filter((p) => p.affordable)
      .sort((a, b) => a.price! - b.price!);
    if (!cheapest) return { state, bought };
    state = act(state, { type: 'buyPower', power: cheapest.power, at });
    bought.push(cheapest.power);
  }
}

/** Swarms from `state`, in tending at `at`, chooses `shell` in the bivouac, takes no vows, buys its powers, and leaves. */
function through(state: GameState, at: number, shell: (swarmed: GameState) => ShellId): Bivouacked {
  let s = act(state, { type: 'swarm', at });
  const chosen = shell(s);
  if (s.bivouac!.shell !== chosen) s = act(s, { type: 'chooseShell', shell: chosen, at });
  const bought = buyPowers(s, at);
  return { state: act(bought.state, { type: 'leaveBivouac', at }), bought: bought.bought };
}

/** The plain player's way up the ladder: from a fallen shell to the next one up (`nextUp`). */
export const climb = (state: GameState, at: number): Bivouacked => through(state, at, (s) => nextUp(s.ladder.defeats));

/** The farming check's way back (spec 06, Pace runner): from a fallen shell to the same shell again, the powers bought as `climb` buys them. */
export const retake = (state: GameState, at: number): Bivouacked => {
  const beaten = state.ladder.shell;
  return through(state, at, () => beaten);
};
