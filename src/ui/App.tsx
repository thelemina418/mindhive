import type { ReadonlySignal, Signal } from '@preact/signals';
import { fmt } from '../engine/num';
import { CATALOGUE, hiveRates, isFree, keyOf, remaining, type Action, type GameState, type Hex, type Variety } from '../engine/engine';
import { HiveMap } from './HiveMap';
import { AllowanceReadout } from './AllowanceReadout';
import { Inspector } from './Inspector';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, used only to stamp the actions the player sends. */
  now: () => number;
  /** What the player has picked up to place: UI state, never saved. */
  picked: Signal<Picked | null>;
  /** What the player is dragging, from press to release: UI state, never saved. */
  drag: Signal<Picked | null>;
  /** The cell shown in the Inspector, set by any click on a cell: UI state, never saved. */
  inspected: Signal<Hex | null>;
}

/** A glyph picked up from the allowance, or from a cell of the hive. */
export type Picked = { readonly from: 'allowance'; readonly variety: Variety } | { readonly from: 'cell'; readonly cell: Hex };

export function App({ state, dispatch, now, picked, drag, inspected }: AppProps) {
  const s = state.value;
  // Placement is locked outside tending: nothing is picked, nothing dispatched.
  const tending = s.session.mode === 'tending';
  const held = tending ? picked.value : null;
  // A glyph being dragged is shown as picked up, with the cells it can go to.
  const shown = tending ? (drag.value ?? held) : null;

  /** Sends `place` for a glyph from the allowance, or `move` for one from a cell, stamped with the time. */
  const placeOrMove = (glyph: Picked, cell: Hex) =>
    dispatch(
      glyph.from === 'allowance'
        ? { type: 'place', variety: glyph.variety, cell, at: now() }
        : { type: 'move', from: glyph.cell, to: cell, at: now() },
    );

  const onCell = (cell: Hex) => {
    // Any click on a cell inspects it, in every mode; picking and placing follow.
    inspected.value = cell;
    if (!tending) return;
    const glyph = s.hive.contents[keyOf(cell)];
    if (glyph?.kind === 'glyph') {
      const same = held?.from === 'cell' && keyOf(held.cell) === keyOf(cell);
      picked.value = same ? null : { from: 'cell', cell };
      return;
    }
    if (held && isFree(s.hive, cell)) {
      placeOrMove(held, cell);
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

  /** Pressing on a glyph starts a drag of it, during tending. */
  const onDragStart = (source: Picked) => {
    if (!tending) return;
    if (source.from === 'allowance' && remaining(s.hive, CATALOGUE[source.variety].planet) <= 0) return;
    drag.value = source;
  };

  /** Releasing a drag over `cell` places or moves the glyph there, if the cell is free. */
  const onDrop = (cell: Hex) => {
    const source = tending ? drag.value : null;
    if (!source || !isFree(s.hive, cell)) return;
    placeOrMove(source, cell);
    picked.value = null;
    inspected.value = cell;
  };

  /** A click handler that sends `type` stamped with the time. */
  const send = (type: 'beginFlow' | 'endFlow') => () => dispatch({ type, at: now() });
  // Any release ends the drag; a release over a cell has already been handled.
  const endDrag = () => (drag.value = null);
  // The rates of the mode producing now; tending shows what flow would make.
  const rates = hiveRates(s, s.session.mode === 'breather' ? 'breather' : 'flow');
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  return (
    <main class="hive" onPointerUp={endDrag} onPointerCancel={endDrag}>
      <p class="readout">Honey · {fmt(s.honey)}</p>
      <HiveMap
        hive={s.hive}
        picked={shown?.from === 'cell' ? shown.cell : null}
        inspected={inspected.value}
        available={(c) => shown !== null && isFree(s.hive, c)}
        onCell={onCell}
        onDragStart={(cell) => onDragStart({ from: 'cell', cell })}
        onDrop={onDrop}
        routes={tending ? [] : rates.routes}
        paths={tending ? [] : rates.paths}
      />
      <Inspector state={s} rates={rates} cell={inspected.value} />
      <AllowanceReadout
        hive={s.hive}
        picked={shown?.from === 'allowance' ? shown.variety : null}
        onPick={onPick}
        onDragStart={(variety) => onDragStart({ from: 'allowance', variety })}
      />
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
