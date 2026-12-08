/**
 * The carried plate (spec 07, Disclosure; spec 08): one quiet plate, shown
 * once, for a save that already held an option when chunk 07 arrived or whose
 * built deeds award achievements. It sets the Opening's plate with only
 * `carriedLines`: one per planet holding an option when `carried` is owed,
 * then one per achievement awarded when `carriedDeeds` is, and `Continue`,
 * which marks both seen (`seeCarried`).
 */
import { carriedLines, type Action, type GameState } from '../engine/engine';

/** The carried plate; `Continue` dispatches `seeCarried`. */
export function Carried({ state, dispatch, now }: { state: GameState; dispatch: (action: Action) => void; now: () => number }) {
  return (
    <section class="opening carried" aria-label="Carried">
      {carriedLines(state).map((line) => (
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
