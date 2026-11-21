import type { ReadonlySignal } from '@preact/signals';
import { fmt } from '../engine/num';
import type { Action, GameState } from '../engine/engine';
import { HiveMap } from './HiveMap';
import { AllowanceReadout } from './AllowanceReadout';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, used only to stamp the actions the player sends. */
  now: () => number;
}

export function App({ state, dispatch, now }: AppProps) {
  const s = state.value;
  /** A click handler that sends `type` stamped with the time. */
  const send = (type: 'beginFlow' | 'endFlow') => () => dispatch({ type, at: now() });
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  return (
    <main class="hive">
      <p class="readout">Honey · {fmt(s.honey)}</p>
      <HiveMap hive={s.hive} />
      <AllowanceReadout hive={s.hive} />
      {s.honesty ? (
        <p class="honesty">
          Away {Math.max(1, Math.round(s.honesty.awaySeconds / 60))} min —{' '}
          <button type="button" onClick={answer(true)}>
            Working
          </button>
          {' · '}
          <button type="button" onClick={answer(false)}>
            Not working
          </button>
        </p>
      ) : s.session.mode === 'flow' ? (
        <button type="button" onClick={send('endFlow')}>
          End flow
        </button>
      ) : (
        <button type="button" onClick={send('beginFlow')}>
          Begin flow
        </button>
      )}
    </main>
  );
}
