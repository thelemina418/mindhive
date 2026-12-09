/** Test helper: games played forward with honey saved, and buildings placed through `place`. */
import { acted, habited } from './cadence.test-helper';
import { advanceTo } from './engine';
import type { Action, BuildingKind, GameState } from './engine';

/** `state`, in tending, with each `[kind, cell]` placed in order at `at`: standing where the hive can pay, else a site. */
export const placed = (state: GameState, places: readonly (readonly [BuildingKind, string])[], at = 0): GameState =>
  acted(state, ...places.map(([kind, cell]): Action => ({ type: 'place', kind, cell, at })));

/** Four combs marked: the three of the Heart's ring on Lilith's map, then 2,0 beyond it, which the hive takes in its first minutes. */
export const FOUR_COMBS: readonly (readonly [BuildingKind, string])[] = [
  ['comb', '1,0'],
  ['comb', '0,1'],
  ['comb', '1,-1'],
  ['comb', '2,0'],
];

/** `state`, with `places` placed, in a focus session on h1 for `minutes` begun at 0. */
export const focusingPlaced = (state: GameState, places: readonly (readonly [BuildingKind, string])[], minutes: number): GameState =>
  acted(placed(state, places), { type: 'beginFocus', habit: 'h1', minutes, at: 0 });

/**
 * A fresh game's first focus session of `minutes` played with nothing
 * placed, ended and dismissed: in tending, nothing built, its honey saved
 * (12,750 after 50 minutes) for buildings placed afterwards to spend.
 */
export function saved(minutes = 50): GameState {
  const at = minutes * 60_000;
  return acted(advanceTo(focusingPlaced(habited(), [], minutes), at), { type: 'endFocus', at }, { type: 'dismiss', at });
}

/** `state`, in tending, with one more `minutes`-long focus session on h1 played from its clock, ended and dismissed: more honey saved. */
export function savedMore(state: GameState, minutes: number): GameState {
  const at = state.clock!;
  const end = at + minutes * 60_000;
  return acted(advanceTo(acted(state, { type: 'beginFocus', habit: 'h1', minutes, at }), end), { type: 'endFocus', at: end }, { type: 'dismiss', at: end });
}
