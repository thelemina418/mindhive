/**
 * The bivouac (spec 06, The bivouac): the pause between attempts, opened by
 * the swarm. Here and nowhere else the next shell is chosen (any defeated, or
 * the next one up), and leaving begins the attempt on it in tending. Its
 * numbers are pure readouts (`ladderReadout`). Pure.
 */
import { bounty, defeatsOf, opens } from './ladder';
import { SHELLS, type ShellId } from './shells';
import { rallyOn } from './swarm';
import { startingBrood, startingHoney } from './queen';
import { advancePlan, deploySite, nextKind, passedOver } from './buildings';
import { vowBrood } from './vows';
import { heldNow } from './habits';
import { D } from './num';
import { TUNING } from './tuning';
import { attempt, type GameState } from './state';

/** Whether `state` is in the bivouac. */
export const inBivouac = (state: GameState): boolean => state.bivouac !== null;

/** Whether `shell` may be chosen now: in the bivouac, open, and not already chosen. */
export const mayChoose = (state: GameState, shell: ShellId): boolean => state.bivouac !== null && state.bivouac.shell !== shell && opens(state.ladder.defeats, shell);

/** `state` with `shell` chosen: laid out from the same seed, so the map shows it as leaving will lay it out. A rally marker off its ground is cleared. */
export function chooseShell(state: GameState, shell: ShellId): GameState {
  if (!mayChoose(state, shell)) return state;
  const map = attempt(state.map.seed, shell).map;
  return { ...state, map, ladder: { ...state.ladder, shell }, bivouac: { ...state.bivouac!, shell }, orders: rallyOn(state.orders, map.cells) };
}

/**
 * `state` out of the bivouac, in tending, on the chosen shell: its layout
 * from the seed the swarm derived, a new attempt (`attempt`), the vows taken
 * bound, the orders kept (a rally marker off the new ground cleared), the
 * build plan at its first kind, the planets held since the bivouac reset
 * to those holding a habit now, and the Queen powers applied (`crowned`).
 */
export function leaveBivouac(state: GameState): GameState {
  const b = state.bivouac;
  if (b === null) return state;
  const begun = attempt(state.map.seed, b.shell);
  return crowned({
    ...state,
    ...begun,
    ladder: { ...state.ladder, shell: b.shell },
    vows: b.vows,
    bivouac: null,
    orders: rallyOn(state.orders, begun.map.cells),
    buildPlan: passedOver({ kinds: state.buildPlan.kinds, next: 0 }, b.vows),
    // "Since the bivouac" starts now: the planets holding a habit as it is left have held one since.
    heldSinceBivouac: heldNow(state),
  });
}

/**
 * `state`, a new attempt just begun on its shell (`attempt`, the build plan
 * at its first kind, the rally marker on its ground), with its Queen powers
 * applied (spec 06, Leaving): Fecund's brood, cast as a new attempt casts
 * it; Viaticum's honey; and with Temenos the plan's first kind standing on
 * the Heart's ring where the hive would deploy it (`deploySite`: every free
 * held cell of a new attempt is on the ring), paid for, its points used, and
 * the plan moved on past it.
 */
function crowned(state: GameState): GameState {
  const { queen } = state;
  const brood = startingBrood(queen) * vowBrood(state.vows);
  const begun: GameState = { ...state, honey: D(startingHoney(queen)), hive: { ...state.hive, brood, soldierBrood: brood * TUNING.castes.soldiers } };
  const kind = nextKind(begun.buildPlan, state.vows);
  const site = queen.temenos > 0 && kind !== null ? deploySite(begun, kind) : null;
  if (site === null || kind === null) return begun;
  return { ...begun, buildings: { ...begun.buildings, [site]: kind }, buildPlan: passedOver(advancePlan(begun.buildPlan), state.vows) };
}

/** One shell open to choose, as the bivouac's panel reads it: its id and name, its defeats so far, what it would pay under the vows taken, and whether it is chosen. */
export interface ShellReadout {
  readonly shell: ShellId;
  readonly name: string;
  readonly defeats: number;
  readonly bounty: number;
  readonly chosen: boolean;
}

/** Each shell open to choose, in ladder order, read from the ladder's defeats and the vows taken (spec 06, Pure readouts). */
export function ladderReadout(state: GameState): readonly ShellReadout[] {
  const { defeats } = state.ladder;
  const vows = state.bivouac?.vows ?? state.vows;
  const chosen = state.bivouac?.shell ?? state.ladder.shell;
  return SHELLS.filter((s) => opens(defeats, s.id)).map((s) => {
    const before = defeatsOf(defeats, s.id);
    return { shell: s.id, name: s.name, defeats: before, bounty: bounty(s, before, vows), chosen: s.id === chosen };
  });
}
