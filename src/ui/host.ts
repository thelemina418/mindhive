import { signal, type ReadonlySignal } from '@preact/signals';
import { advanceTo, apply, type Action, type GameState } from '../engine/engine';

/**
 * The browser side of the engine. It owns the clock: it is told the wall-clock
 * time on each frame and on each action, and brings the state up to it with
 * `advanceTo`. The engine itself never reads a clock.
 */
export interface Host {
  readonly state: ReadonlySignal<GameState>;
  /** A rendered frame at wall-clock `now` (ms). */
  frame(now: number): void;
  /** Passes time up to `action.at`, then applies the action. */
  dispatch(action: Action): void;
  /**
   * Swaps in a whole state (an imported save). The clock carries on from the
   * current state, and credited time never falls below what it already was.
   */
  replace(next: GameState): void;
  /** Starts over from `initial` at wall-clock `now`, as a freshly opened tab would (a re-read save). */
  restart(initial: GameState, now: number): void;
}

/**
 * A fresh seed for a new game's hive, from `random` (Math.random by default).
 * Picking it is UI-side randomness; the engine only ever lays a seed out.
 */
export const freshSeed = (random: () => number = Math.random): number => Math.floor(random() * 2 ** 32);

/**
 * Starts the host at wall-clock `now`. A loaded state is first brought up to
 * `now`, so the gap since its last clock event (a tab closed mid-focus) passes
 * by the trust rules, classified by the presence it was saved with.
 */
export function createHost(initial: GameState, now: number): Host {
  const state = signal(advanceTo(initial, now));
  const catchUp = (to: number): void => {
    state.value = advanceTo(state.value, to);
  };

  return {
    state,
    frame: catchUp,
    dispatch(action) {
      catchUp(action.at);
      state.value = apply(state.value, action);
    },
    replace(next) {
      const current = state.value;
      state.value = { ...next, clock: current.clock, credited: Math.max(current.credited, next.credited) };
    },
    restart(initial, now) {
      state.value = advanceTo(initial, now);
    },
  };
}

/**
 * The browser's local calendar day of wall-clock `ms`, as `YYYY-MM-DD`: the
 * host's side of the Almanac's day buckets, so the engine reads no timezone.
 */
export function localDayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
