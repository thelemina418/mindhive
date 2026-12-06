/** Test helper: build plans written through the plan's own edits. */
import { acted, habited } from './cadence.test-helper';
import { advanceTo } from './engine';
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

/**
 * A fresh game's first focus session of `minutes` played on an emptied plan,
 * ended and dismissed: in tending, nothing built, its honey saved (12,750
 * after 50 minutes) for a plan added afterwards to spend.
 */
export function saved(minutes = 50): GameState {
  const at = minutes * 60_000;
  return acted(advanceTo(focusingPlanned(habited(), [], minutes), at), { type: 'endFocus', at }, { type: 'dismiss', at });
}

/** `state`, in tending, with one more `minutes`-long focus session on h1 played from its clock, ended and dismissed: more honey saved. */
export function savedMore(state: GameState, minutes: number): GameState {
  const at = state.clock!;
  const end = at + minutes * 60_000;
  return acted(advanceTo(acted(state, { type: 'beginFocus', habit: 'h1', minutes, at }), end), { type: 'endFocus', at: end }, { type: 'dismiss', at: end });
}
