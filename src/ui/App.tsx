import type { ReadonlySignal } from '@preact/signals';
import { fmt } from '../num/num';
import type { Action, GameState } from '../engine/engine';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, used only to stamp the actions the player sends. */
  now: () => number;
}

export function App({ state, dispatch, now }: AppProps) {
  const s = state.value;
  return (
    <main class="hive">
      <p class="readout">Honey · {fmt(s.honey)}</p>
      {s.session.mode === 'flow' ? (
        <button type="button" onClick={() => dispatch({ type: 'endFlow', at: now() })}>
          End flow
        </button>
      ) : (
        <button type="button" onClick={() => dispatch({ type: 'beginFlow', at: now() })}>
          Begin flow
        </button>
      )}
    </main>
  );
}
