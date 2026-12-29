/**
 * The Opening (spec 03, Disclosure; recovered from the game as built's, #85):
 * one quiet plate shown once, before the first screen, saying what the game
 * is and how its cadence works. `Begin` leaves it for the first screen; it
 * starts no session. On the sheet (ADR 0024; #371) it reads down one edge:
 * the Heart as the map draws it, the name large, the words, then `Begin`.
 */
import type { Action } from '../engine/engine';
import { hex, HiveHeart } from './mapArt';

/** The Opening's words, spec 03's: paragraphs, each of the lines the plate sets it in. */
export const OPENING: readonly (readonly string[])[] = [
  ['A hive that grows while you work.'],
  [
    'Begin a focus session and go to your work. The bees take ground,',
    'make honey and fight the hollow beside them.',
    'Between sessions the hive is still, and you decide what it does next.',
    'Step away for a breather and it works harder.',
  ],
];

/** The Opening plate; `Begin` dispatches `seeOpening`. */
export function Opening({ dispatch, now }: { dispatch: (action: Action) => void; now: () => number }) {
  return (
    <section class="opening" aria-label="Opening">
      {/* The sheet's first drawing: the Heart, the one painted cell, as the map draws it. */}
      <svg class="opening-mark map-key" viewBox="-11 -11 22 22" aria-hidden="true">
        <g class="ground comb painted">
          <polygon points={hex(1)} />
        </g>
        <g class="cell held">
          <HiveHeart />
        </g>
      </svg>
      <h1>Mindhive</h1>
      {OPENING.map((lines, p) => (
        <p key={p}>
          {lines.map((line, i) => (
            <>
              {/* The plate's line breaks; on a narrow sheet they go, and the space keeps the words apart. */}
              {i > 0 && <br />}
              {i > 0 && ' '}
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
