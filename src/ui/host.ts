import { signal, type ReadonlySignal } from '@preact/signals';
import { advanceTo, apply, TUNING, type Action, type GameState } from '../engine/engine';

/**
 * The browser side of the engine. It owns the clock: it is told the wall-clock
 * time on each frame and on each action, and brings the state up to it with
 * `advanceTo` alone, open or closed: the hive plays only in focus and
 * breathers, and is frozen in tending. The engine itself never reads a clock.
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
 * `state` brought up to wall-clock `now`. A gap longer than
 * `TUNING.stopped` in a page last seen in view is one it was not running for,
 * so it passes as hidden time does (#509): past the plan it is held, and the
 * honesty report asks. The page then stands in view again.
 */
function caughtUp(state: GameState, now: number): GameState {
  if (!state.visible || state.clock === null || now - state.clock <= TUNING.stopped * 1000) return advanceTo(state, now);
  return apply(advanceTo({ ...state, visible: false }, now), { type: 'show', at: now });
}

/**
 * Starts the host at wall-clock `now`. A loaded state is first brought up to
 * `now`, so the gap since its last clock event (a tab closed mid-focus) passes
 * by the trust rules, classified by the presence it was saved with, or as
 * hidden where it is longer than a page in view ever leaves.
 */
export function createHost(initial: GameState, now: number): Host {
  const state = signal(caughtUp(initial, now));
  const catchUp = (to: number): void => {
    state.value = caughtUp(state.value, to);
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
      state.value = caughtUp(initial, now);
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

/** The browser's local time of wall-clock `ms`, as `hh:mm`. */
export function localClock(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
