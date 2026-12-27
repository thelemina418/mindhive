import { SHEETS, type Action, type GameState } from '../engine/engine';

export interface SettingsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The Settings (spec 03, Settings and saves), beside the save controls:
 * Overrun (a planned session runs on past its length, on by default), the
 * chime at a session's or breather's end, the hive screen's single keys
 * (`HiveKeys.tsx`; #524), and the sheet the game is drawn on
 * (ADR 0024): the system's, the light one or the dark one. Overrun, the
 * chime and the keys each read as name · state, pressed while on; the sheet is one choice
 * of three, the one chosen pressed. None touches the hive.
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
        <button type="button" aria-pressed={state.keys} onClick={() => dispatch({ type: 'setKeys', on: !state.keys, at: now() })}>
          {`Single keys · ${state.keys ? 'on' : 'off'}`}
        </button>
        <span class="sheet-setting">
          <span class="name" id="sheet-setting">
            Sheet
          </span>
          <span class="choice" role="group" aria-labelledby="sheet-setting">
            {SHEETS.map((sheet) => (
              <button key={sheet} type="button" aria-pressed={state.sheet === sheet} onClick={() => dispatch({ type: 'setSheet', sheet, at: now() })}>
                {sheet}
              </button>
            ))}
          </span>
        </span>
      </div>
    </section>
  );
}
