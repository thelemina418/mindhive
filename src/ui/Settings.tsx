import type { Action, GameState } from '../engine/engine';

export interface SettingsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The Settings (spec 03, Settings and saves), beside the save controls:
 * Overrun (a planned session runs on past its length, on by default) and the
 * chime at a session's or breather's end. Each reads as name · state, pressed
 * while on. Neither touches the hive.
 */
export function Settings({ state, dispatch, now }: SettingsProps) {
  const chime = !state.mute;
  return (
    <section class="settings" aria-label="Settings">
      <h3>Settings</h3>
      <div>
        <button type="button" aria-pressed={state.overrun} onClick={() => dispatch({ type: 'setOverrun', on: !state.overrun, at: now() })}>
          {`Overrun · ${state.overrun ? 'on' : 'off'}`}
        </button>
        <button type="button" aria-pressed={chime} onClick={() => dispatch({ type: 'setMute', on: chime, at: now() })}>
          {`Chime · ${chime ? 'on' : 'off'}`}
        </button>
      </div>
    </section>
  );
}
