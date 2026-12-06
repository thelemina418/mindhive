/**
 * The Inspector (spec 02, Drawing it; spec 04, UI): the clicked cell's lines,
 * and below them, in tending only, what may be done there: `Rally here` on
 * any cell, `Clear rally` on the rally marker's own. During focus and
 * breathers it shows the lines alone.
 */
import { permits, waitsFor, type Action, type GameState, type Intent } from '../engine/engine';
import { inspectorLines } from './inspect';

export interface InspectorProps {
  state: GameState;
  /** The cell inspected. */
  cell: string;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function Inspector({ state: s, cell, dispatch, now }: InspectorProps) {
  const tending = waitsFor(s, 'setRally') === null;
  const rally: Intent = { type: 'setRally', rally: s.orders.rally === cell ? null : cell };
  const send = (intent: Intent) => {
    if (permits(s, intent) === true) dispatch({ ...intent, at: now() } as Action);
  };
  return (
    <aside class="inspector" aria-label="Inspector">
      {inspectorLines(s, cell).map((line) => (
        <p key={line}>{line}</p>
      ))}
      {tending && (
        <div class="inspector-actions">
          <button type="button" disabled={permits(s, rally) !== true} onClick={() => send(rally)}>
            {s.orders.rally === cell ? 'Clear rally' : 'Rally here'}
          </button>
        </div>
      )}
    </aside>
  );
}
