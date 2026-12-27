/**
 * The farming check (spec 06, Pace runner; Guardrails: "Farming has a
 * ceiling"): at each swarm from Gamaliel's fall on, a copy of the game
 * retakes the shell just beaten instead (same Queen powers, no vows), from
 * the first tending after the hive swarmed on, until it falls. Its royal
 * jelly per credited hour (its repeat bounty and its reliquaries' first takes
 * ÷ its time to the fall) is compared with taking the next shell (first
 * bounty ÷ its time to the fall). Target: the next is better on every rung.
 */
import { defeatsOf, paid, reliquaryJelly, shellById, type GameState, type ShellId } from '../engine/engine';
import { retake } from './between';

/** What an attempt yielded to its fall: the royal jelly gained in it and its credited hours, from its swarm to the fall. */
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
 * The retake's yield from `state`, the plain player in tending at `at` on the
 * shell it swarmed to from `beaten`: a copy marks `beaten` by hand and
 * swarms back (`retake`), and is played by `play` until it falls again. Its
 * jelly is the shell's repeat bounty and its reliquaries' first takes, not the jelly
 * held, which the copy spends on Queen powers as it goes. Null when the shell
 * doesn't fall.
 */
export function farm(state: GameState, at: number, play: Play, beaten: ShellId): Earned | null {
  const before = defeatsOf(state.ladder.defeats, beaten);
  const fell = (s: GameState) => defeatsOf(s.ladder.defeats, beaten) > before;
  const start = retake(state, at, beaten);
  const end = play(start, fell);
  if (!fell(end)) return null;
  const index = end.ladder.defeats.findIndex((d, i) => d.shell === beaten && i >= start.ladder.defeats.length);
  const relics = (end.ladder.reliquaries[beaten]?.length ?? 0) - (start.ladder.reliquaries[beaten]?.length ?? 0);
  return { jelly: paid(end.ladder.defeats, index) + relics * reliquaryJelly(shellById(beaten)), hours: (end.ladder.defeats[index]!.credited - start.credited) / 3600 };
}
