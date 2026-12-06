import type { ReadonlySignal, Signal } from '@preact/signals';
import { fmt } from '../engine/num';
import type { Action, GameState } from '../engine/engine';
import type { Refusal } from '../save/store';
import { AlmanacView } from './Almanac';
import { HeartMap } from './HeartMap';
import { localDayKey } from './host';
import { SaveControls } from './SaveControls';

/** The view on screen: the hive, or the Almanac once disclosed. */
export type View = 'hive' | 'almanac';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  now: () => number;
  view: Signal<View>;
  saves: { exportText: () => string; importText: (text: string) => true | Refusal; clearSave: () => void };
}

/** Whether the Almanac is disclosed: once a session has ended, or a save brought habits or history with it. */
export const showsAlmanac = (s: GameState): boolean => s.history.length > 0 || s.habits.length > 0;

/**
 * The screen as chunk 01 has it: the ledger, the map with the Heart, the
 * Almanac once disclosed, and the save controls, which also take a save
 * exported from the game as built (ADR 0017).
 */
export function App({ state, dispatch, now, view, saves }: AppProps) {
  const s = state.value;
  const almanac = showsAlmanac(s);
  const screen = almanac ? view.value : 'hive';
  return (
    <div class="screen">
      <header class="top">
        <p class="ledger">
          <span class="name">Honey</span> · <span class="value">{fmt(s.honey)}</span>
        </p>
        {almanac && (
          <nav class="views" aria-label="Views">
            <button type="button" aria-pressed={screen === 'hive'} onClick={() => (view.value = 'hive')}>
              Hive
            </button>
            <button type="button" aria-pressed={screen === 'almanac'} onClick={() => (view.value = 'almanac')}>
              Almanac
            </button>
          </nav>
        )}
      </header>
      {screen === 'almanac' ? (
        <section class="almanac" aria-label="Almanac">
          <h2 class="visually-hidden">Almanac</h2>
          <AlmanacView state={s} dispatch={dispatch} now={now} localDay={localDayKey} />
          <SaveControls {...saves} />
        </section>
      ) : (
        <main class="hive">
          <HeartMap />
          <footer class="hive-foot">
            <SaveControls {...saves} />
          </footer>
        </main>
      )}
    </div>
  );
}
