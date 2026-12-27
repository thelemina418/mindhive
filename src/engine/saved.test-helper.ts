/** Test helper: games played forward with honey saved, and buildings raised with it through `raise`. */
import { acted, habited } from './cadence.test-helper';
import { advanceTo } from './engine';
import type { BuildingKind, GameState } from './engine';

/** `state`, in tending, with each of `kinds` raised a level in turn at `at`, its honey paid. */
export const bought = (state: GameState, kinds: readonly BuildingKind[], at = 0): GameState => acted(state, ...kinds.map((building) => ({ type: 'raise' as const, building, at })));

/**
 * A fresh game's first focus session of `minutes` played with nothing
 * raised, ended and dismissed: in tending, every bee a worker, its honey
 * saved for buildings raised afterwards to spend.
 */
export function saved(minutes = 50): GameState {
  const at = minutes * 60_000;
  return acted(advanceTo(acted(habited(), { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes, at: 0 }), at), { type: 'endFocus', at }, { type: 'dismiss', at });
}

/** `state`, in tending, with one more `minutes`-long focus session on h1 played from its clock, ended and dismissed: more honey saved. */
export function savedMore(state: GameState, minutes: number): GameState {
  const at = state.clock!;
  const end = at + minutes * 60_000;
  return acted(advanceTo(acted(state, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes, at }), end), { type: 'endFocus', at: end }, { type: 'dismiss', at: end });
}
