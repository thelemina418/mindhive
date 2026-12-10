/**
 * The bivouac (spec 06, The bivouac): the pause between attempts, opened by
 * the swarm. Here and nowhere else the next shell is chosen (any defeated, or
 * the next one up), and leaving begins the attempt on it in tending. Its
 * numbers are pure readouts (`ladderReadout`). Pure.
 */
import { bounty, defeatsOf, highestFallen, opens } from './ladder';
import { LAST_NAMED, ladderTo, shellAt, type ShellId } from './shells';
import { rallyOn } from './swarm';
import { startingBrood, startingHoney } from './queen';
import { vowBrood } from './vows';
import { heldNow } from './habits';
import { D } from './num';
import { attempt, inBivouac, type GameState } from './state';

/** Whether `shell` may be chosen now: in the bivouac, open, and not already chosen. */
export const mayChoose = (state: GameState, shell: ShellId): boolean => inBivouac(state) && state.bivouac.shell !== shell && opens(state.ladder.defeats, shell);

/** `state` with `shell` chosen: laid out from the same seed, so the map shows it as leaving will lay it out. A rally marker off its ground is cleared. */
export function chooseShell(state: GameState, shell: ShellId): GameState {
  if (!mayChoose(state, shell)) return state;
  const map = attempt(state.map.seed, shell).map;
  return { ...state, map, ladder: { ...state.ladder, shell }, bivouac: { ...state.bivouac!, shell }, orders: rallyOn(state.orders, map.cells) };
}

/**
 * `state` out of the bivouac, in tending, on the chosen shell: its layout
 * from the seed the swarm derived, a new attempt (`attempt`), the vows taken
 * bound, the orders kept (a rally marker off the new ground cleared), no
 * buildings or sites, the planets held since the bivouac reset to those
 * holding a habit now, and the Queen powers applied (spec 06, Leaving):
 * Fecund's brood, Ascesis's smaller, cast as a new attempt casts it;
 * Viaticum's honey; and Temenos's mark, unspent, so the first building
 * placed on held ground stands with its honey paid (spec 04, Placement and
 * sites).
 */
export function leaveBivouac(state: GameState): GameState {
  if (!inBivouac(state)) return state;
  const { bivouac: b, queen } = state;
  const begun = attempt(state.map.seed, b.shell, startingBrood(queen) * vowBrood(b.vows));
  return {
    ...state,
    ...begun,
    honey: D(startingHoney(queen)),
    ladder: { ...state.ladder, shell: b.shell },
    vows: b.vows,
    bivouac: null,
    orders: rallyOn(state.orders, begun.map.cells),
    temenos: queen.temenos > 0 ? 'unspent' : 'none',
    // "Since the bivouac" starts now: the planets holding a habit as it is left have held one since.
    heldSinceBivouac: heldNow(state),
  };
}

/** One shell open to choose, as the bivouac's panel reads it: its id and name, its defeats so far, what it would pay under the vows taken, and whether it is chosen. */
export interface ShellReadout {
  readonly shell: ShellId;
  readonly name: string;
  readonly defeats: number;
  readonly bounty: number;
  readonly chosen: boolean;
}

/** How many numbered shells the bivouac lists: the highest open ones. */
const NUMBERED_LISTED = 2;

/**
 * Each shell the bivouac lists to choose, in ladder order, read from the
 * ladder's defeats and the vows taken (spec 06, Pure readouts): every named
 * shell open, and only the two highest numbered shells open (spec 08), so the
 * list stays short far up the ladder. `mayChoose` still allows any open shell.
 */
export function ladderReadout(state: GameState): readonly ShellReadout[] {
  const { defeats } = state.ladder;
  const vows = state.bivouac?.vows ?? state.vows;
  const chosen = state.bivouac?.shell ?? state.ladder.shell;
  const top = highestFallen(defeats) + 1;
  const numbered = Array.from({ length: NUMBERED_LISTED }, (_, i) => top - NUMBERED_LISTED + 1 + i).filter((p) => p > LAST_NAMED).map((p) => shellAt(p));
  const open = [...ladderTo(Math.min(top, LAST_NAMED)), ...numbered].filter((s) => opens(defeats, s.id));
  return open.map((s) => {
    const before = defeatsOf(defeats, s.id);
    return { shell: s.id, name: s.name, defeats: before, bounty: bounty(s, before, vows), chosen: s.id === chosen };
  });
}
