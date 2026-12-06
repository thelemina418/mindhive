import { useSignal, type ReadonlySignal, type Signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { waitsFor, type Action, type GameState } from '../engine/engine';
import type { Refusal } from '../save/store';
import { AlmanacView } from './Almanac';
import { inspectorLines, ledgerLines } from './inspect';
import { ShellMap } from './ShellMap';
import { localDayKey } from './host';
import { SaveControls } from './SaveControls';
import { SessionBar } from './SessionBar';
import { Reports } from './ReturnReport';
import { listenForSheetDismissal, type BeginDraft } from './BeginFocusDialog';

/** The view on screen: the hive, or the Almanac once disclosed. */
export type View = 'hive' | 'almanac';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The wall clock (ms) the bees on the map move by; `now` when not given. Differs from `now` only under `?speed`. */
  wall?: () => number;
  view: Signal<View>;
  /** The cell clicked into the Inspector, or null. */
  selected: Signal<string | null>;
  saves: { exportText: () => string; importText: (text: string) => true | Refusal; clearSave: () => void };
}

/** Whether the Almanac is disclosed: once a session has ended, or a save brought habits or history with it. */
export const showsAlmanac = (s: GameState): boolean => s.history.length > 0 || s.habits.length > 0;

/**
 * The screen: the session bar, the ledger, the map of the hive and Lilith
 * with the Inspector beneath it once a cell is clicked, the Almanac once
 * disclosed, and the save controls, which also take a save exported from the
 * game as built (ADR 0017). Outside tending the hive is on screen, and every
 * tending control is drawn disabled: the map, ledger and Inspector stay live.
 */
export function App({ state, dispatch, now, wall = now, view, selected, saves }: AppProps) {
  const s = state.value;
  // The Begin focus sheet's draft while it is open: UI state, never saved.
  const begin = useSignal<BeginDraft | null>(null);
  useEffect(() => listenForSheetDismissal(document, begin), [begin]);
  // The tending controls wait, as the plan does, for the end of focus or a breather.
  const tending = waitsFor(s, 'setPlan') === null;
  const almanac = showsAlmanac(s);
  const screen = almanac && tending ? view.value : 'hive';
  const ledger = ledgerLines(s);
  return (
    <div class="screen">
      <SessionBar state={s} dispatch={dispatch} now={now} begin={begin} />
      <header class="top">
        <div class="ledgers">
          <p class="ledger">
            <span class="name">Honey</span> · <span class="value">{ledger.honey}</span>
          </p>
          <p class="ledger">
            <span class="name">Bees</span> · <span class="value">{ledger.bees}</span>
          </p>
          <p class="ledger">
            <span class="value">{ledger.front}</span>
          </p>
        </div>
        {almanac && (
          <nav class="views" aria-label="Views">
            <button type="button" disabled={!tending} aria-pressed={screen === 'hive'} onClick={() => (view.value = 'hive')}>
              Hive
            </button>
            <button type="button" disabled={!tending} aria-pressed={screen === 'almanac'} onClick={() => (view.value = 'almanac')}>
              Almanac
            </button>
          </nav>
        )}
      </header>
      <Reports state={s} dispatch={dispatch} now={now} />
      {screen === 'almanac' ? (
        <section class="almanac" aria-label="Almanac">
          <h2 class="visually-hidden">Almanac</h2>
          <AlmanacView state={s} dispatch={dispatch} now={now} localDay={localDayKey} />
          <SaveControls {...saves} />
        </section>
      ) : (
        <main class="hive">
          <ShellMap state={s} selected={selected} wall={wall} />
          {selected.value !== null && (
            <aside class="inspector" aria-label="Inspector">
              {inspectorLines(s, selected.value).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </aside>
          )}
          <footer class="hive-foot">
            <SaveControls {...saves} disabled={!tending} />
          </footer>
        </main>
      )}
    </div>
  );
}
