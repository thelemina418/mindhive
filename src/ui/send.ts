/**
 * The one way a control acts: it asks `permits`, and dispatches its intent
 * stamped with the clock only when permitted, so a click on a control the
 * state refuses does nothing.
 */
import { permits, type Action, type GameState, type Intent } from '../engine/engine';

/** A sender for `state`: dispatches an intent, stamped `now()`, when `permits` allows it. */
export const sender =
  (state: GameState, dispatch: (action: Action) => void, now: () => number) =>
  (intent: Intent): void => {
    if (permits(state, intent) === true) dispatch({ ...intent, at: now() } as Action);
  };
