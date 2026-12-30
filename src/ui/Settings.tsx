import { useEffect } from 'preact/hooks';
import { useSignal, type Signal } from '@preact/signals';
import { SHEETS, waitsFor, type Action, type GameState } from '../engine/engine';
import { NUMBERS, type Numbers } from '../engine/num';
import { FEEDBACK_FORM, version } from './about';
import { Modal } from './Modal';
import { canKeep, lookForCopy, offline } from './offline';
import { notesDue, noteNotes } from './notesSeen';
import { PatchNotes } from './PatchNotes';
import { SaveControls, type Saves } from './SaveControls';

export interface SettingsProps {
  state: GameState;
  /** Whether the sheet is open. */
  open: Signal<boolean>;
  dispatch: (action: Action) => void;
  now: () => number;
  /** What the save's controls do. */
  saves: Saves;
}

/** Each way of writing numbers, shown as one million and more reads in it. */
const READS: Readonly<Record<Numbers, string>> = { letters: '12.12M', scientific: '1.21e7' };

/** Whether the game would open here without a connection (#679), looked for as the sheet opens. */
function Offline() {
  useEffect(() => void lookForCopy(), []);
  return (
    <div class="setting">
      <span>Offline play</span>
      <span>{offline.value ? 'Ready' : canKeep() ? 'Not ready yet' : 'Not in this browser'}</span>
    </div>
  );
}

/** One setting: its name, then its ways as one segmented choice, the one chosen pressed. */
function Row<T extends string>({ name, ways, chosen, reads = (way) => way, onPick }: { name: string; ways: readonly T[]; chosen: T; reads?: (way: T) => string; onPick: (way: T) => void }) {
  const id = `${name.toLowerCase().replaceAll(' ', '-')}-setting`;
  return (
    <div class="setting">
      <span id={id}>{name}</span>
      <span class="choice" role="group" aria-labelledby={id}>
        {ways.map((way) => (
          <button key={way} type="button" aria-pressed={way === chosen} onClick={() => onPick(way)}>
            {reads(way)}
          </button>
        ))}
      </span>
    </div>
  );
}

const SWITCH = ['on', 'off'] as const;

/**
 * The Settings (spec 03, Settings and saves), one sheet opened by the
 * gear on the top strip, on every screen from the first (#543): the sheet the game is drawn
 * on (ADR 0024), light, dark or the system's; how numbers from a million up
 * are written (#613); the chime at a session's or breather's end; Overrun (a
 * planned session runs on past its length); and the hive screen's single keys
 * (`HiveKeys.tsx`; #524). None touches the hive. Then the save, folded
 * (#657), its copies and the ways of starting over, and under it the feedback
 * form (#631), whether the game opens here without a connection (#679), and
 * the version to write on the form (#632), with the patch notes beside it
 * (#697): the game sends nothing.
 */
export function Settings({ state, open, dispatch, now, saves }: SettingsProps) {
  // The patch notes, which take this sheet's place while they are open: UI state, never saved.
  const notes = useSignal(false);
  if (notes.value) return <PatchNotes open={notes} />;
  if (!open.value) return null;
  const close = () => (open.value = false);
  const onOff = (on: boolean) => (on ? 'on' : 'off');
  return (
    <Modal class="report-modal" card="report settings" label="Settings" kind="settings" onDismiss={close} opensOn=".settings-close">
      <h2>Settings</h2>
      <Row name="Sheet" ways={SHEETS} chosen={state.sheet} onPick={(sheet) => dispatch({ type: 'setSheet', sheet, at: now() })} />
      <Row name="Numbers" ways={NUMBERS} chosen={state.numbers} reads={(way) => READS[way]} onPick={(numbers) => dispatch({ type: 'setNumbers', numbers, at: now() })} />
      <Row name="Chime" ways={SWITCH} chosen={onOff(!state.mute)} onPick={(way) => dispatch({ type: 'setMute', on: way === 'off', at: now() })} />
      <Row name="Overrun" ways={SWITCH} chosen={onOff(state.overrun)} onPick={(way) => dispatch({ type: 'setOverrun', on: way === 'on', at: now() })} />
      <Row name="Single keys" ways={SWITCH} chosen={onOff(state.keys)} onPick={(way) => dispatch({ type: 'setKeys', on: way === 'on', at: now() })} />
      <SaveControls {...saves} credited={state.credited} now={now} locked={waitsFor(state, 'setPlan') !== null} onDone={close} />
      <div class="setting">
        <span>Feedback</span>
        <a href={FEEDBACK_FORM} target="_blank" rel="noopener noreferrer">
          Open the form
        </a>
      </div>
      <Offline />
      <div class="setting">
        <span>Version</span>
        <span class="build">
          <span class="version">{version}</span>
          <button
            type="button"
            data-unseen={notesDue() || undefined}
            onClick={() => {
              close();
              noteNotes();
              notes.value = true;
            }}
          >
            Patch notes
          </button>
        </span>
      </div>
      <div class="settings-foot">
        <button type="button" class="settings-close" onClick={close}>
          Close
        </button>
      </div>
    </Modal>
  );
}
