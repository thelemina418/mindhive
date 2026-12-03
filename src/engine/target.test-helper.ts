import { apply, canTarget, divertedInto, nextAutoTarget, type Action, type GameState } from './engine';
import { cellsWithin, type Hex } from './hive';

/** Whether no glyph would divert qi into `cell` were it the target. */
const takesNothing = (state: GameState, cell: Hex): boolean =>
  divertedInto({ ...state, hive: { ...state.hive, target: cell } }, cell).toNumber() === 0;

/**
 * Test helper: leaves the hive diverting nothing in focus, for tests of a
 * layout's rates as with no target. With a target taking diversion, or none
 * but one the hive would choose (as it does when focus begins), it targets a
 * qliphah no glyph diverts into; otherwise unchanged. Tending only. When
 * every targetable qliphah would take diversion, it drops the target from the
 * state instead, as no action can: that holds for reading rates, but focus
 * or a breather begun from it chooses a target again.
 */
export function aside(state: GameState): GameState {
  const { target } = state.hive;
  if (target ? takesNothing(state, target) : nextAutoTarget(state) === null) return state;
  const cell = cellsWithin(state.hive.maxRadius + 1).find((c) => canTarget(state, c) && takesNothing(state, c));
  if (!cell) return { ...state, hive: { ...state.hive, target: null } };
  return apply(state, { type: 'target', cell, at: 0 });
}

/**
 * Test helper: `actions` applied to `s` in turn, then `aside` unless one of
 * them targets a qliphah, so a layout diverts only into a target the test
 * chose.
 */
export const laidOut = (s: GameState, ...actions: Action[]): GameState => {
  const out = actions.reduce(apply, s);
  return actions.some((a) => a.type === 'target') ? out : aside(out);
};
