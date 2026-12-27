/**
 * The hive by keyboard (#524): while the hive screen is up, its keys act
 * wherever focus is on it. Each does what a control already does and asks
 * `permits` as that control does. None acts while a dialog is open, while
 * something is typed into, on a key a focused control has used, or with
 * Ctrl, Alt or Meta held. The single keys can be turned off, on the sheet
 * that lists them or in the Settings; the arrows stay.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { buildingsHere, type Action, type GameState } from '../engine/engine';
import { centreOf } from './geometry';
import { nextStop, readKey, stopsOf, type KeyAct } from './hiveKeys';
import { beelineTo } from './Inspector';
import { focusCell } from './mapKeys';
import { cellAt, glideTo, navigatorOf } from './mapNavigation';
import { Modal } from './Modal';
import { sender } from './send';
import { ordersWork } from './WorkSheet';
import { FIT, zoomAt, type Viewport } from './viewport';

export interface HiveKeysProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  viewport: Signal<Viewport>;
  /** The cell the Inspector reads, or null: what `b` draws the beeline to. */
  inspected: string | null;
  /** The cell the sheet of Works is open on (`WorkSheet.tsx`), or null. */
  work: Signal<string | null>;
  /** Whether the sheet of keys is open. */
  open: Signal<boolean>;
}

/** Whether `el` takes the key itself: whatever is typed into, and a slider its arrows. */
function takes(el: Element | null, act: KeyAct): boolean {
  if (el instanceof HTMLInputElement) return el.type !== 'range' || act.act === 'walk';
  return el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable);
}

export function HiveKeys({ state, dispatch, now, viewport, inspected, work, open }: HiveKeysProps) {
  const act = (does: KeyAct): boolean => {
    const map = document.querySelector('svg.map');
    const nav = navigatorOf(viewport);
    const send = sender(state, dispatch, now);
    const here = cellAt(document.activeElement);
    if (does.act === 'help') open.value = true;
    else if (does.act === 'raise') {
      const building = buildingsHere(state)[does.nth];
      if (building === undefined) return false;
      send({ type: 'raise', building });
    } else if (map === null || nav === null) return false;
    else if (does.act === 'walk') {
      // From no cell, the walk starts at the map's one stop in the tab order, and that cell takes the arrow.
      const stop = map.querySelector<SVGElement>('[data-cell][tabindex="0"]');
      if (here !== null || stop === null) return false;
      stop.focus();
      stop.dispatchEvent(new KeyboardEvent('keydown', { key: does.arrow, bubbles: true, cancelable: true }));
    } else if (does.act === 'zoom') glideTo(nav, zoomAt(nav.target ?? viewport.value, does.by, here === null ? null : centreOf(here), nav.frame));
    else if (does.act === 'fit') glideTo(nav, FIT);
    else if (does.act === 'jump') {
      const to = nextStop(stopsOf(state, does.to), here, does.back);
      if (to !== null) focusCell(map, to);
    } else if (inspected === null || !state.map.cells[inspected]) return true;
    else if (does.act === 'work') {
      if (ordersWork(state, inspected)) work.value = inspected;
    } else {
      const { intent, may } = beelineTo(state, inspected);
      if (may) send(intent);
    }
    return true;
  };
  // Bound once: the handler reads the last render's state.
  const last = useRef({ act, on: state.keys });
  last.current = { act, on: state.keys };
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('[aria-modal="true"]')) return;
      const does = readKey(e, last.current.on);
      if (does === null || takes(document.activeElement, does)) return;
      if (last.current.act(does)) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  if (!open.value) return null;
  const close = () => (open.value = false);
  return (
    <Modal class="report-modal" card="report keys" label="Keys" kind="keys" onDismiss={close} opensOn=".keys-close">
      <h2>Keys</h2>
      <dl>
        {keyLines(state).map(([keys, does]) => (
          <div key={does}>
            <dt>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </dt>
            <dd>{does}</dd>
          </div>
        ))}
      </dl>
      <div class="keys-foot">
        <button type="button" aria-pressed={state.keys} onClick={() => dispatch({ type: 'setKeys', on: !state.keys, at: now() })}>
          {`Single keys · ${state.keys ? 'on' : 'off'}`}
        </button>
        <button type="button" class="keys-close" onClick={close}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/** Each key and what it does, as the sheet lists them. A digit for each building here. */
export const keyLines = (state: GameState): readonly (readonly [readonly string[], string])[] => [
  [['←', '→', '↑', '↓'], 'Walk the map, cell by cell'],
  [['Enter'], 'Keep the cell in the Inspector, or let it go'],
  [['h'], 'The Heart, then the shell’s'],
  [['f'], 'The front, a cell a press'],
  [['d'], 'The shell’s next demon'],
  [['Shift', 'f', 'd'], 'The one before'],
  [['+', '-', '0'], 'Closer, further, the whole map'],
  [['b', 'w'], 'The beeline to a cell, or a Work on it, in tending'],
  [buildingsHere(state).map((_, i) => String(i + 1)), 'Raise a building, in the panel’s order, in tending'],
  [['?'], 'This list'],
];
