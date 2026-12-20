/**
 * The ladder's defeats and their bounties (spec 06, Defeat and Bounty): a
 * shell's defeat count, the royal jelly a defeat pays, what her first
 * completion pays (spec 06, Between shells), and whether the ledger shows
 * royal jelly. Everything is read from `ladder.defeats` and
 * `ladder.completions`, with no flags. Pure.
 */
import { add, D, gt, ZERO } from './num';
import { CHORONZON, PROPYLAIA_PLACE, shellById, shellOf, type Shell, type ShellId } from './shells';
import { TUNING } from './tuning';
import { vowBounty } from './vows';
import type { Defeat, GameState, VowId } from './state';

/** How many times `shell` has fallen among `defeats`. */
export const defeatsOf = (defeats: readonly Defeat[], shell: ShellId): number => defeats.filter((d) => d.shell === shell).length;

/**
 * Whether `shell` is open on the ladder (spec 06, Propylaia, the threshold):
 * Propylaia always; any other once a shell has fallen and its place is at most
 * one above the highest place fallen. For a game begun on Propylaia that is the
 * first defeat of the one before; a save from before her keeps every shell it
 * had open, and gains her, not fallen. Jelly never opens one.
 */
export function opens(defeats: readonly Defeat[], shell: ShellId): boolean {
  const place = shellById(shell).place;
  return place === PROPYLAIA_PLACE || (defeats.length > 0 && place <= highestFallen(defeats) + 1);
}

/** The highest place on the ladder among `defeats`' shells, or Propylaia's (−1) with none. */
export const highestFallen = (defeats: readonly Defeat[]): number => Math.max(PROPYLAIA_PLACE, ...defeats.map((d) => shellById(d.shell).place));

/**
 * The royal jelly `shell` pays on a defeat with `before` defeats of it already
 * recorded, under `vows`: `base × growth^place` (Choronzon's × `abyss.bounty`,
 * the burst past the Abyss), × `repeat^before`, × each vow's factor, rounded
 * to whole jelly.
 */
export const bounty = (shell: Shell, before: number, vows: readonly VowId[]): number =>
  Math.round(TUNING.bounty.base * TUNING.bounty.growth ** shell.place * (shell.id === CHORONZON ? TUNING.abyss.bounty : 1) * TUNING.bounty.repeat ** before * vowBounty(vows));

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

/** The royal jelly `shell`'s first completion pays under `vows`: `completion.jelly` × her first bounty, × each vow's factor, rounded to whole jelly (spec 06, Between shells). */
export const completionPays = (shell: Shell, vows: readonly VowId[]): number => Math.round(TUNING.completion.jelly * bounty(shell, 0, []) * vowBounty(vows));

/** Whether `shell` has been completed before. */
export const completed = (state: GameState, shell: ShellId): boolean => state.ladder.completions.some((c) => c.shell === shell);

/** `state` with the shell attempted now completed: the completion recorded, and on her first its royal jelly paid. Called by `play` the step her last cell is taken. */
export function complete(state: GameState): Pick<GameState, 'ladder' | 'jelly'> & { readonly paid: number } {
  const paid = completed(state, state.ladder.shell) ? 0 : completionPays(shellOf(state), state.vows);
  const entry: Defeat = { shell: state.ladder.shell, vows: state.vows, credited: state.credited };
  return { ladder: { ...state.ladder, completions: [...state.ladder.completions, entry] }, jelly: add(state.jelly, D(paid)), paid };
}
