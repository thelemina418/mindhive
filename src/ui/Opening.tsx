/**
 * The Opening (spec 03, Disclosure; recovered from the game as built's, #85):
 * one quiet plate shown once, before the first screen, saying what the game
 * is and how its cadence works. `Begin` leaves it for the first screen; it
 * starts no session.
 */
import type { Action } from '../engine/engine';

/** The Opening's words, spec 03's: paragraphs, each of the lines the plate sets it in. */
export const OPENING: readonly (readonly string[])[] = [
  ['A hive that grows while you work.'],
  [
    'Begin a focus session and go to your work. The bees take ground,',
    'make honey and fight the shell beside them.',
    'Between sessions the hive is still, and you decide what it does next.',
    'Step away for a breather and it works harder.',
  ],
];

/** The Opening plate; `Begin` dispatches `seeOpening`. */
export function Opening({ dispatch, now }: { dispatch: (action: Action) => void; now: () => number }) {
  return (
    <section class="opening" aria-label="Opening">
      <h1>Mindhive</h1>
      {OPENING.map((lines, p) => (
        <p key={p}>
          {lines.map((line, i) => (
            <>
              {i > 0 && <br />}
              {line}
            </>
          ))}
        </p>
      ))}
      <p class="opening-actions">
        <button type="button" autofocus onClick={() => dispatch({ type: 'seeOpening', at: now() })}>
          Begin
        </button>
      </p>
    </section>
  );
}
