/**
 * The carried plate (spec 07, Disclosure): one quiet plate, shown once, for
 * a save that already held an option when chunk 07 arrived. It sets the
 * Opening's plate with only `carriedReadout`'s lines, one per planet holding
 * an option, and `Continue`, which marks it seen (`seeCarried`).
 */
import { carriedReadout, type Action, type GameState } from '../engine/engine';

/** The carried plate; `Continue` dispatches `seeCarried`. */
export function Carried({ state, dispatch, now }: { state: GameState; dispatch: (action: Action) => void; now: () => number }) {
  return (
    <section class="opening carried" aria-label="Carried">
      {carriedReadout(state).map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p class="opening-actions carried-actions">
        <button type="button" autofocus onClick={() => dispatch({ type: 'seeCarried', at: now() })}>
          Continue
        </button>
      </p>
    </section>
  );
}
