import { signal, type ReadonlySignal } from '@preact/signals';
import { advance, apply, type Action, type GameState } from '../engine/engine';

/**
 * The browser side of the engine. It owns the clock: it is told the wall-clock
 * time on each frame and on each action, and turns the gap since the last one
 * into `advance` calls. The engine itself never reads a clock.
 */
export interface Shell {
  readonly state: ReadonlySignal<GameState>;
  /** A rendered frame at wall-clock `now` (ms). */
  frame(now: number): void;
  /** Passes time up to `action.at`, then applies the action. */
  dispatch(action: Action): void;
  /** Swaps in a whole state (an imported save). The clock carries on from the last frame. */
  replace(next: GameState): void;
}

export function createShell(initial: GameState, now: number): Shell {
  const state = signal(initial);
  let last = now;

  const catchUp = (to: number): void => {
    const gap = Math.max(0, to - last) / 1000;
    last = Math.max(last, to);
    const s = state.value;
    if (gap > 0 && s.session.mode !== 'tending') state.value = advance(s, gap, s.session.mode);
  };

  return {
    state,
    frame: catchUp,
    dispatch(action) {
      catchUp(action.at);
      state.value = apply(state.value, action);
    },
    replace(next) {
      state.value = next;
    },
  };
}
