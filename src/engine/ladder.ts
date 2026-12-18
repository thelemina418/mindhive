/**
 * The ladder's defeats and their bounties (spec 06, Defeat and Bounty): a
 * shell's defeat count, the royal jelly a defeat pays, the tribute a defeated
 * shell pays (spec 06, Tribute), and whether the ledger shows royal jelly. Everything is read from `ladder.defeats`, with no flags.
 * Pure.
 */
import { add, D, div, gt, mul, sub, ZERO, type Num } from './num';
import { CHORONZON, PROPYLAIA_PLACE, shellById, shellOf, type Shell, type ShellId } from './shells';
import { TUNING } from './tuning';
import { vowBounty } from './vows';
import type { Defeat, GameState, ReportStart, VowId } from './state';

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

/** Milliseconds in an hour. Tribute is counted per played hour, in whole milliseconds as `play` counts time. */
const HOUR_MS = 3_600_000;

/**
 * The royal jelly a defeated shell pays as tribute over `ms` played
 * milliseconds: `tribute.share` of the bounty its last defeat paid, per
 * played hour. Nothing before any defeat.
 */
export function tribute(defeats: readonly Defeat[], ms: number): Num {
  if (defeats.length === 0 || !(ms > 0)) return ZERO;
  return div(mul(paid(defeats, defeats.length - 1) * TUNING.tribute.share, ms), HOUR_MS);
}

/**
 * The tribute paid since `from`, a return report's start: the royal jelly
 * gained since, less the bounty of a fall since (the last defeat's).
 */
export function tributeSince(state: GameState, from: ReportStart): Num {
  const { fellAt } = state.hive;
  const { defeats } = state.ladder;
  const fell = fellAt !== null && fellAt > from.played && defeats.length > 0;
  return sub(sub(state.jelly, from.jelly), fell ? paid(defeats, defeats.length - 1) : 0);
}
