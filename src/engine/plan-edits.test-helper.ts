/** Test helper: build plans written through the plan's own edits. */
import { acted } from './cadence.test-helper';
import type { Action, BuildingKind, GameState } from './engine';

/** `state`, in tending, with its build plan emptied and `kinds` added in order, marked at its first. */
export const planned = (state: GameState, kinds: readonly BuildingKind[], at = 0): GameState =>
  acted(
    state,
    ...state.buildPlan.kinds.map((): Action => ({ type: 'removeFromPlan', index: 0, at })),
    ...kinds.map((kind): Action => ({ type: 'addToPlan', kind, at })),
  );

/** `state`, planned with `kinds`, in a focus session on h1 for `minutes` begun at 0. */
export const focusingPlanned = (state: GameState, kinds: readonly BuildingKind[], minutes: number): GameState =>
  acted(planned(state, kinds), { type: 'beginFocus', habit: 'h1', minutes, at: 0 });
