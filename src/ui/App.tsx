import type { ReadonlySignal, Signal } from '@preact/signals';
import { fmt } from '../engine/num';
import { CATALOGUE, isFree, keyOf, remaining, type Action, type GameState, type Hex, type Variety } from '../engine/engine';
import { HiveMap } from './HiveMap';
import { AllowanceReadout } from './AllowanceReadout';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, used only to stamp the actions the player sends. */
  now: () => number;
  /** What the player has picked up to place: UI state, never saved. */
  picked: Signal<Picked | null>;
}

/** A glyph picked up from the allowance, or from a cell of the hive. */
export type Picked = { readonly from: 'allowance'; readonly variety: Variety } | { readonly from: 'cell'; readonly cell: Hex };

export function App({ state, dispatch, now, picked }: AppProps) {
  const s = state.value;
  // Placement is locked outside tending: nothing is picked, nothing dispatched.
  const tending = s.session.mode === 'tending';
  const held = tending ? picked.value : null;

  const onCell = (cell: Hex) => {
    if (!tending) return;
    const glyph = s.hive.contents[keyOf(cell)];
    if (glyph?.kind === 'glyph') {
      const same = held?.from === 'cell' && keyOf(held.cell) === keyOf(cell);
      picked.value = same ? null : { from: 'cell', cell };
      return;
    }
    if (held && isFree(s.hive, cell)) {
      dispatch(
        held.from === 'allowance'
          ? { type: 'place', variety: held.variety, cell, at: now() }
          : { type: 'move', from: held.cell, to: cell, at: now() },
      );
    }
    picked.value = null;
  };

  const onPick = (variety: Variety) => {
    if (!tending) return;
    if (held?.from === 'cell') {
      // A glyph picked up from the hive goes back to the allowance.
      dispatch({ type: 'remove', cell: held.cell, at: now() });
      picked.value = null;
    } else if (held?.variety === variety || remaining(s.hive, CATALOGUE[variety].planet) <= 0) {
      picked.value = null;
    } else {
      picked.value = { from: 'allowance', variety };
    }
  };

  /** A click handler that sends `type` stamped with the time. */
  const send = (type: 'beginFlow' | 'endFlow') => () => dispatch({ type, at: now() });
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  return (
    <main class="hive">
      <p class="readout">Honey · {fmt(s.honey)}</p>
      <HiveMap
        hive={s.hive}
        picked={held?.from === 'cell' ? held.cell : null}
        available={(c) => held !== null && isFree(s.hive, c)}
        onCell={onCell}
      />
      <AllowanceReadout hive={s.hive} picked={held?.from === 'allowance' ? held.variety : null} onPick={onPick} />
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
