import type { ReadonlySignal } from '@preact/signals';
import { fmt } from '../engine/num';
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
      {s.honesty ? (
        <p class="honesty">
          Away {Math.max(1, Math.round(s.honesty.awaySeconds / 60))} min —{' '}
          <button type="button" onClick={() => dispatch({ type: 'answerHonesty', working: true, at: now() })}>
            Working
          </button>
          {' · '}
          <button type="button" onClick={() => dispatch({ type: 'answerHonesty', working: false, at: now() })}>
            Not working
          </button>
        </p>
      ) : s.session.mode === 'flow' ? (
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
