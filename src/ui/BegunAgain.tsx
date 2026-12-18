/**
 * The plate of an attempt begun again (#350): one quiet plate, shown once,
 * for a save whose attempt was in progress when the tended hive arrived. It
 * sets the carried plate's look with `beganAgainLines` (what began again,
 * and that nothing lasting was lost) and `Continue`, which marks it seen
 * (`seeBeganAgain`).
 */
import { beganAgainLines, type Action, type GameState } from '../engine/engine';

/** The plate of an attempt begun again; `Continue` dispatches `seeBeganAgain`. */
export function BegunAgain({ state, dispatch, now }: { state: GameState; dispatch: (action: Action) => void; now: () => number }) {
  return (
    <section class="opening carried" aria-label="Begun again">
      {beganAgainLines(state).map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p class="opening-actions carried-actions">
        <button type="button" autofocus onClick={() => dispatch({ type: 'seeBeganAgain', at: now() })}>
          Continue
        </button>
      </p>
    </section>
  );
}
