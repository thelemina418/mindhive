/**
 * The bivouac (spec 06, The bivouac): the pause between attempts, opened by
 * the swarm. Here and nowhere else the next shell is chosen (any open: Propylaia,
 * any defeated, or the next one up), and leaving begins the attempt on it in
 * tending. Its numbers are pure readouts for the Tree it is chosen from
 * (`ladderReadout`, `shellReadout`). Pure.
 */
import { bounty, defeatsOf, highestFallen, opens } from './ladder';
import { LAST_NAMED, SHELLS, shellAt, shellById, type ShellId } from './shells';
import { rallyOn } from './swarm';
import { startingBrood, startingHoney } from './queen';
import { vowBrood } from './vows';
import { heldNow } from './habits';
import { add, D } from './num';
import { attempt, DEFAULT_ORDERS, inBivouac, type AttemptField, type GameState, type Orders, type Queen, type VowId } from './state';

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
 * Fecund's brood, Ascesis's smaller, cast as a new attempt casts it, with
 * a new attempt's caste mix; Viaticum's honey beside its own; and Temenos's mark, unspent, so the first building
 * placed on held ground stands with its honey paid (spec 04, Placement and
 * sites).
 */
export function leaveBivouac(state: GameState): GameState {
  if (!inBivouac(state)) return state;
  const b = state.bivouac;
  return {
    ...state,
    ...begin(state, b.shell, b.vows),
    ladder: { ...state.ladder, shell: b.shell },
    vows: b.vows,
    bivouac: null,
    // "Since the bivouac" starts now: the planets holding a habit as it is left have held one since.
    heldSinceBivouac: heldNow(state),
  };
}

/**
 * What an attempt on `shell` under `vows` begins with, laid out from
 * `state`'s seed (spec 06, Leaving): a new attempt (`attempt`) of Fecund's
 * brood, Ascesis's smaller; Viaticum's honey beside its own; a new
 * attempt's caste mix, the push and the rally marker kept (a marker off the
 * new ground cleared); and Temenos's mark, unspent, if she holds it.
 * Leaving the bivouac begins one, and so does a save whose attempt was in
 * progress when the tended hive arrived (#350).
 */
export function begin(state: { readonly map: Pick<GameState['map'], 'seed'>; readonly queen: Queen; readonly orders: Pick<Orders, 'push' | 'rally'> }, shell: ShellId, vows: readonly VowId[]): Pick<GameState, AttemptField | 'orders'> {
  const { queen } = state;
  const begun = attempt(state.map.seed, shell, startingBrood(queen) * vowBrood(vows));
  return {
    ...begun,
    honey: add(begun.honey, D(startingHoney(queen))),
    // The caste mix starts as a new attempt's (spec 04, The tended hive, Orders); the push and the rally marker are kept.
    orders: rallyOn({ ...DEFAULT_ORDERS, push: state.orders.push, rally: state.orders.rally }, begun.map.cells),
    temenos: queen.temenos > 0 ? 'unspent' : 'none',
  };
}

/**
 * One shell as the bivouac's Tree reads it (spec 06, The bivouac): its id and
 * name, the sphere it is averse to (Propylaia and a numbered shell none), whether
 * it is open, its defeats so far, what it would pay under the vows taken, and
 * whether it is chosen.
 */
export interface ShellReadout {
  readonly shell: ShellId;
  readonly name: string;
  readonly averse: string | null;
  readonly open: boolean;
  readonly defeats: number;
  readonly bounty: number;
  readonly chosen: boolean;
}

/** `shell` as the bivouac reads it, from the ladder's defeats and the vows taken (spec 06, Pure readouts). */
export function shellReadout(state: GameState, shell: ShellId): ShellReadout {
  const { defeats } = state.ladder;
  const s = shellById(shell);
  const before = defeatsOf(defeats, s.id);
  const vows = state.bivouac?.vows ?? state.vows;
  const chosen = state.bivouac?.shell ?? state.ladder.shell;
  return { shell: s.id, name: s.name, averse: s.averse, open: opens(defeats, s.id), defeats: before, bounty: bounty(s, before, vows), chosen: s.id === chosen };
}

/** The highest numbered shell open (`Shell 11` and up), or null while Thaumiel has not fallen. Every numbered shell below it has fallen. */
export function highestNumberedOpen(state: GameState): number | null {
  const top = highestFallen(state.ladder.defeats) + 1;
  return top > LAST_NAMED ? top : null;
}

/**
 * The Tree's cells (spec 06, The bivouac): every named shell in ladder order,
 * open or not, then the one cell the numbered shells share, showing the
 * highest open (`Shell 11`, unopened, while none is). The bivouac steps that
 * cell down through the numbered shells already defeated with `shellReadout`;
 * `mayChoose` allows any open shell.
 */
export function ladderReadout(state: GameState): readonly ShellReadout[] {
  const numbered = shellAt(highestNumberedOpen(state) ?? LAST_NAMED + 1);
  return [...SHELLS, numbered].map((s) => shellReadout(state, s.id));
}
