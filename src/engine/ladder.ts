/**
 * The ladder's defeats and their bounties (spec 06, Defeat and Bounty): a
 * shell's defeat count, the royal jelly a defeat pays, what its first
 * completion pays (spec 06, Between shells), and whether the ledger shows
 * royal jelly. Everything is read from `ladder.defeats` and
 * `ladder.completions`, with no flags. Pure.
 */
import { add, D, gt, ZERO } from './num';
import { CHORONZON, PROPYLAIA_PLACE, shellById, shellOf, type Shell, type ShellId } from './shells';
import { TUNING } from './tuning';
import { vowKept } from './vows';
import { type Defeat, type GameState } from './state';

/** How many times `shell` has fallen among `defeats`. */
export const defeatsOf = (defeats: readonly Defeat[], shell: ShellId): number => defeats.filter((d) => d.shell === shell).length;

type Climber = Pick<GameState, 'ladder'> & Partial<Pick<GameState, 'second'>>;

/** The farthest of `place` and the ladder's end in early access (`early.ends`, #630) that `state` may go to: past the end, only a save already past it, by a shell fallen or a hive there. */
export function reach(state: Climber, place: number): number {
  const { ends } = TUNING.early;
  const hives = [state.ladder.shell, ...(state.second?.hive ? [state.second.hive.shell] : [])];
  const past = highestFallen(state.ladder.defeats) > ends || hives.some((id) => shellById(id).place > ends);
  return past ? place : Math.min(place, ends);
}

/** The highest open place: one above the highest fallen, as far as early access goes. */
export const highestOpen = (state: Climber): number => reach(state, highestFallen(state.ladder.defeats) + 1);

/**
 * Whether `shell` is open on the ladder (spec 06, Propylaia, the threshold):
 * Propylaia always; any other once a shell has fallen and its place is at most
 * one above the highest place fallen, and no farther than early access goes. For a game begun on Propylaia that is the
 * first defeat of the one before; a save from before it keeps every shell it
 * had open, and gains it, not fallen. Jelly never opens one.
 */
export function opens(state: Climber, shell: ShellId): boolean {
  const place = shellById(shell).place;
  return place === PROPYLAIA_PLACE || (state.ladder.defeats.length > 0 && place <= highestOpen(state));
}

/** Whether `shell` waits for the game and not for the player: past early access's end, with every hollow up to it freed. */
export const closed = (state: Climber, shell: ShellId): boolean => {
  const { place } = shellById(shell);
  return place > highestOpen(state) && highestFallen(state.ladder.defeats) >= TUNING.early.ends;
};

/** Whether early access has just been played to its end: its last hollow fallen for the first time, and the hive still on it. */
export const atTheEnd = (state: Climber): boolean => {
  const last = state.ladder.defeats.filter((d) => shellById(d.shell).place === TUNING.early.ends);
  return last.length === 1 && shellById(state.ladder.shell).place === TUNING.early.ends && highestOpen(state) === TUNING.early.ends;
};

/** Opens the ladder to its top for this process: what climbs it whole, the pace runner and the tests of what is past the end, calls it first. */
export function wholeLadder(): void {
  TUNING.early.ends = Infinity;
}

/** The highest place on the ladder among `defeats`' shells, or Propylaia's (−1) with none. */
export const highestFallen = (defeats: readonly Defeat[]): number => Math.max(PROPYLAIA_PLACE, ...defeats.map((d) => shellById(d.shell).place));

/** What `shell` pays in full, before it is rounded to whole jelly: `base × growth^place` (Choronzon's × `abyss.bounty`, the burst past the Abyss). */
const inFull = (shell: Shell): number => TUNING.bounty.base * TUNING.bounty.growth ** shell.place * (shell.id === CHORONZON ? TUNING.abyss.bounty : 1);

/** `shell`'s first bounty, in whole jelly. */
export const firstBounty = (shell: Shell): number => Math.round(inFull(shell));

/** The royal jelly the vow's `level` pays on `shell`, once: `vows.pays` of the first bounty at the place it then holds as, that many up the ladder (the Abyss's burst left out), in whole jelly. */
export const vowBounty = (shell: Shell, level: number): number => (level <= 0 ? 0 : Math.max(1, Math.round(TUNING.vows.pays * TUNING.bounty.base * TUNING.bounty.growth ** (shell.place + level))));

/**
 * The royal jelly `shell` pays on a defeat under a vow at `vow`, with `defeats`
 * already recorded (spec 09, What lasts): the shell's first bounty, × `repeat` for
 * each defeat before, rounded; and over it what that level pays, first kept there (`vowBounty`).
 */
export function bounty(shell: Shell, defeats: readonly Defeat[], vow = 0): number {
  const before = defeatsOf(defeats, shell.id);
  return Math.round(inFull(shell) * TUNING.bounty.repeat ** before) + (vow > (vowKept(defeats, shell.id) ?? 0) ? vowBounty(shell, vow) : 0);
}

/** What the shell attempted now pays when its heart is taken, under the attempt's vow. */
export const bountyNow = (state: GameState): number => bounty(shellOf(state), state.ladder.defeats, state.vow);

/** The place in `ladder.defeats` of the shell attempted's last fall: the hive's own, where it has fallen. The other hive's may have come since, on another shell. */
export const fallOf = ({ ladder }: Pick<GameState, 'ladder'>): number => ladder.defeats.map((d) => d.shell).lastIndexOf(ladder.shell);

/** What the defeat at `index` of `defeats` paid. */
export function paid(defeats: readonly Defeat[], index: number): number {
  const d = defeats[index]!;
  return bounty(shellById(d.shell), defeats.slice(0, index), d.vow);
}

/** `state` with the shell attempted now defeated: the defeat recorded and its bounty paid. Called by `play` the step its heart is taken. */
export function defeat(state: GameState): Pick<GameState, 'ladder' | 'jelly'> {
  const entry: Defeat = { shell: state.ladder.shell, vow: state.vow, credited: state.credited, ...(state.hero === null ? {} : { hero: state.hero.id }) };
  return { ladder: { ...state.ladder, defeats: [...state.ladder.defeats, entry] }, jelly: add(state.jelly, D(bountyNow(state))) };
}

/** Whether the ledger shows royal jelly: once there is any, or any shell has fallen. */
export const showsJelly = (state: GameState): boolean => gt(state.jelly, ZERO) || state.ladder.defeats.length > 0;

/** The royal jelly `shell`'s first completion pays: `completion.jelly` × the shell's first bounty, rounded to whole jelly (spec 06, Between shells). */
export const completionPays = (shell: Shell): number => Math.round(TUNING.completion.jelly * firstBounty(shell));

/** Whether the hive is on the gate it has just passed, the game's first fall (#503): what waits there is the first swarm, and taking the last of its cells pays nothing. */
export const pastTheGate = (state: Pick<GameState, 'ladder'>): boolean => state.ladder.defeats.length === 1 && state.ladder.shell === 'propylaia';

/** Whether `shell` has been completed before. */
export const completed = (state: GameState, shell: ShellId): boolean => state.ladder.completions.some((c) => c.shell === shell);

/** `state` with the shell attempted now completed: the completion recorded, and on its first its royal jelly paid. Called by `play` the step the shell's last cell is taken. */
export function complete(state: GameState): Pick<GameState, 'ladder' | 'jelly'> & { readonly paid: number } {
  const paid = completed(state, state.ladder.shell) ? 0 : completionPays(shellOf(state));
  const entry: Defeat = { shell: state.ladder.shell, vow: state.vow, credited: state.credited };
  return { ladder: { ...state.ladder, completions: [...state.ladder.completions, entry] }, jelly: add(state.jelly, D(paid)), paid };
}
