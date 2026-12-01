import type { Action, GameState } from '../engine/engine';

export interface SettingsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The Almanac's Settings group (spec 11), beside Save: Overrun (a planned
 * session runs on past its plan) and Mute (the chime at a session's or
 * breather's end). Each reads as name · state, pressed while on.
 */
export function Settings({ state, dispatch, now }: SettingsProps) {
  return (
    <section class="settings" aria-label="Settings">
      <h3>Settings</h3>
      <div>
        <button type="button" aria-pressed={state.overrun} onClick={() => dispatch({ type: 'setOverrun', on: !state.overrun, at: now() })}>
          {`Overrun · ${state.overrun ? 'on' : 'off'}`}
        </button>
        <button type="button" aria-pressed={state.mute} onClick={() => dispatch({ type: 'setMute', on: !state.mute, at: now() })}>
          {`Mute · ${state.mute ? 'on' : 'off'}`}
        </button>
      </div>
    </section>
  );
}
