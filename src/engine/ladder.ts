/**
 * The ladder's defeats and their bounties (spec 06, Defeat and Bounty): a
 * shell's defeat count, the royal jelly a defeat pays, and whether the ledger
 * shows royal jelly. Everything is read from `ladder.defeats`, with no flags.
 * Pure.
 */
import { add, D, gt, ZERO } from './num';
import { shellById, shellOf, type Shell, type ShellId } from './shells';
import { TUNING } from './tuning';
import type { Defeat, GameState, VowId } from './state';

/** How many times `shell` has fallen among `defeats`. */
export const defeatsOf = (defeats: readonly Defeat[], shell: ShellId): number => defeats.filter((d) => d.shell === shell).length;

/**
 * The royal jelly `shell` pays on a defeat with `before` defeats of it already
 * recorded, under `vows`: `base × growth^place`, × `repeat^before`, × each
 * vow's factor, rounded to whole jelly.
 */
export const bounty = (shell: Shell, before: number, vows: readonly VowId[]): number =>
  Math.round(TUNING.bounty.base * TUNING.bounty.growth ** shell.place * TUNING.bounty.repeat ** before * TUNING.vows.bounty ** vows.length);

/** What the shell attempted now pays when its heart is taken, under the attempt's vows. */
export const bountyNow = (state: GameState): number => bounty(shellOf(state), defeatsOf(state.ladder.defeats, state.ladder.shell), state.vows);

/** What the defeat at `index` of `defeats` paid. */
export function paid(defeats: readonly Defeat[], index: number): number {
  const d = defeats[index]!;
  return bounty(shellById(d.shell), defeatsOf(defeats.slice(0, index), d.shell), d.vows);
}

/** `state` with the shell attempted now defeated: the defeat recorded and its bounty paid. Called by `play` the step its heart is taken. */
export function defeat(state: GameState): Pick<GameState, 'ladder' | 'jelly'> {
  const entry: Defeat = { shell: state.ladder.shell, vows: state.vows, credited: state.credited };
  return { ladder: { ...state.ladder, defeats: [...state.ladder.defeats, entry] }, jelly: add(state.jelly, D(bountyNow(state))) };
}

/** Whether the ledger shows royal jelly: once there is any, or any shell has fallen. */
export const showsJelly = (state: GameState): boolean => gt(state.jelly, ZERO) || state.ladder.defeats.length > 0;
