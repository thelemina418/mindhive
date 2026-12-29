import { SHEETS, type Action, type GameState } from '../engine/engine';
import { NUMBERS, type Numbers } from '../engine/num';

export interface SettingsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** Each way of writing numbers, shown as one million and more reads in it. */
const READS: Readonly<Record<Numbers, string>> = { letters: '12.12M', scientific: '1.21e7' };

/**
 * The Settings (spec 03, Settings and saves), beside the save controls:
 * Overrun (a planned session runs on past its length, on by default), the
 * chime at a session's or breather's end, the hive screen's single keys
 * (`HiveKeys.tsx`; #524), the sheet the game is drawn on
 * (ADR 0024): the system's, the light one or the dark one, and how numbers
 * from a million up are written (#613). Overrun, the chime and the keys each
 * read as name · state, pressed while on; the sheet and the numbers are each
 * one choice of a few, the one chosen pressed. None touches the hive.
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
        <span class="choice-setting">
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
        <span class="choice-setting">
          <span class="name" id="numbers-setting">
            Numbers
          </span>
          <span class="choice" role="group" aria-labelledby="numbers-setting">
            {NUMBERS.map((numbers) => (
              <button key={numbers} type="button" aria-pressed={state.numbers === numbers} onClick={() => dispatch({ type: 'setNumbers', numbers, at: now() })}>
                {READS[numbers]}
              </button>
            ))}
          </span>
        </span>
      </div>
    </section>
  );
}
