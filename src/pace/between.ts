/**
 * The plain player between shells (spec 06, Between shells: The plain
 * player): it never sets the scout, so it always swarms by itself to the
 * highest open shell and never completes one, and takes no vow. In every
 * tending, before its honey purchases, it buys the cheapest Queen power
 * whenever the jelly covers one, and packs its kit: the kinds it would place
 * first (an armoury, a nursery, a lodge, then a chandlery on a shell that
 * sends husks), as far as the next attempt's starting propolis go. Every
 * step goes through `apply` (`act`).
 */
import { kitCost, queenReadout, swarmsTo, shellById, startingPropolis, type BuildingKind, type GameState, type QueenPower, type ShellId } from '../engine/engine';
import { act, BUILD_LIST, WALLED_LIST } from './cycle';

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
      .sort((a, b) => a.price! - b.price!);
    if (!cheapest) return { state, bought };
    state = act(state, { type: 'buyPower', power: cheapest.power, at });
    bought.push(cheapest.power);
  }
}

/** The plain player's kit for the attempt the next swarm begins: its list on the scouted shell (a chandlery only where she sends husks), as far as the starting propolis go. */
export function kitFor(state: GameState): BuildingKind[] {
  const next = swarmsTo(state);
  const list = next !== null && shellById(next).husks !== null ? WALLED_LIST : BUILD_LIST;
  const kit: BuildingKind[] = [];
  for (const kind of list) if (kitCost([...kit, kind]) <= startingPropolis(state)) kit.push(kind);
  return kit;
}

/** `state` with the plain player's Queen powers bought and its kit packed, as it does first in every tending. */
export function betweenShells(state: GameState, at: number): Bought {
  const bought = buyPowers(state, at);
  const kit = kitFor(bought.state);
  const same = kit.length === bought.state.kit.length && kit.every((k, i) => k === bought.state.kit[i]);
  return { state: same ? bought.state : act(bought.state, { type: 'setKit', kinds: kit, at }), bought: bought.bought };
}

/** The farming check's way back (spec 06, Pace runner): from tending on the shell the hive swarmed to, `shell` scouted by hand and swarmed to, abandoning the new attempt. */
export const retake = (state: GameState, at: number, shell: ShellId): GameState => act(act(state, { type: 'scout', shell, at }), { type: 'swarm', at });
