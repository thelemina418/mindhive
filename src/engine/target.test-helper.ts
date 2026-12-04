import { canTarget, nextAutoTarget, targetingIfDiverted, type Action, type GameState } from './engine';
import { cellsWithin, type Hex } from './hive';
import { acted, edited, targeting } from './scenario.test-helper';

/** Whether no glyph would divert qi into `cell` were it the target. */
const takesNothing = (state: GameState, cell: Hex): boolean => targetingIfDiverted(state, cell) === null;

/**
 * Test helper: leaves the hive diverting nothing in focus, for tests of a
 * layout's rates as with no target. With a target taking diversion, or none
 * but one the hive would choose (as it does when focus begins), it targets a
 * qliphah no glyph diverts into; otherwise unchanged. Tending only. When
 * every targetable qliphah would take diversion, it drops the target from the
 * state instead, as no action can (`edited`): that holds for reading rates, but focus
 * or a breather begun from it chooses a target again.
 */
export function aside(state: GameState): GameState {
  const { target } = state.hive;
  if (target ? takesNothing(state, target) : nextAutoTarget(state) === null) return state;
  const cell = cellsWithin(state.hive.maxRadius + 1).find((c) => canTarget(state, c) && takesNothing(state, c));
  if (!cell) return edited((s) => ({ ...s, hive: { ...s.hive, target: null } }))(state);
  return targeting(cell)(state);
}

/**
 * Test helper: `actions` applied to `s` in turn (`acted`, so each must be
 * allowed; a target as `targeting`, so one the hive chose already stands),
 * then `aside` unless one of them targets a qliphah, so a layout diverts
 * only into a target the test chose.
 */
export const laidOut = (s: GameState, ...actions: Action[]): GameState => {
  const out = actions.reduce((state, a) => (a.type === 'target' ? targeting(a.cell, a.at) : acted(a))(state), s);
  return actions.some((a) => a.type === 'target') ? out : aside(out);
};
