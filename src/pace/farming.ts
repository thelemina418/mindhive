/**
 * The farming check (spec 06, Pace runner; Guardrails: "Farming has a
 * ceiling"): at each swarm from Gamaliel's fall on, a copy of the game
 * retakes the shell just beaten instead (same Queen powers, no vows) until it
 * falls. Its royal jelly per credited hour (its repeat bounty ÷ its time to
 * the fall) is compared with taking the next shell (first bounty ÷ its time
 * to the fall). The copy stops at the one-second step the shell falls in,
 * so the only tribute it counts is that step's tail, next to nothing. Target:
 * the next is better on every rung.
 */
import { defeatsOf, type GameState, type ShellId } from '../engine/engine';
import { sub, toNumber } from '../engine/num';
import { retake } from './bivouac';

/** What an attempt yielded to its fall: the royal jelly gained in it and its credited hours, from leaving the bivouac to the fall. */
export interface Earned {
  readonly jelly: number;
  readonly hours: number;
}

/** One rung of the check: the shell retaken and its yield, the next shell and its yield; null for one that didn't fall within the run. */
export interface Rung {
  readonly retaken: ShellId;
  readonly retake: Earned | null;
  readonly next: ShellId;
  readonly taken: Earned | null;
}

/** Royal jelly per credited hour, and 0 for an attempt that never fell. */
export const jellyRate = (y: Earned | null): number => (y === null || !(y.hours > 0) ? 0 : y.jelly / y.hours);

/** Whether taking the next shell yields more jelly per credited hour than retaking the one just beaten. */
export const nextBetter = (rung: Rung): boolean => jellyRate(rung.taken) > jellyRate(rung.retake);

/** Plays `start`, as the plain player would, until `until` holds or the run's cap, and returns where it stopped. */
export type Play = (start: GameState, until: (s: GameState) => boolean) => GameState;

/**
 * The retake's yield from `state`, the plain player in tending at `at` with
 * its shell just fallen: a copy swarms, retakes that shell (`retake`), and is
 * played by `play` until it falls again. Null when it doesn't fall.
 */
export function farm(state: GameState, at: number, play: Play): Earned | null {
  const beaten = state.ladder.shell;
  const before = defeatsOf(state.ladder.defeats, beaten);
  const fell = (s: GameState) => defeatsOf(s.ladder.defeats, beaten) > before;
  const start = retake(state, at).state;
  const end = play(start, fell);
  if (!fell(end)) return null;
  return { jelly: toNumber(sub(end.jelly, start.jelly)), hours: (end.credited - start.credited) / 3600 };
}
