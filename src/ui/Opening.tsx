/**
 * The Opening (spec 10, #85): shown once, before the first screen of a new
 * game, one quiet plate in the Finale's manner. It says in a few dry lines
 * what the game is and how its cadence works. `Begin` or Enter leaves it for
 * the first screen; it starts no session. Its words stay as the Grimoire's
 * first entry.
 */
import { showsOpening, type GameState } from '../engine/engine';
import type { AppProps } from './appProps';

/** The Opening's words: paragraphs, each of the lines the plate sets it in. */
export const OPENING: readonly (readonly string[])[] = [
  ['Work on something real. While you focus, your hive works too:', 'qi flows from your glyphs to the Heart and becomes honey.'],
  ['Between sessions, tend it. Spend honey, place glyphs,', 'push back the shells that seal the hive.'],
  ["Rest when a breather is banked. The hive works harder while you're away."],
];

/** The Opening as prose, paragraphs a blank line apart: the Grimoire entry's body. */
export const OPENING_TEXT = OPENING.map(asProse).join('\n\n');

/** One paragraph's lines run together as prose. */
function asProse(lines: readonly string[]): string {
  return lines.join(' ');
}

/** The Opening plate; `Begin` dispatches `seeOpening`. */
export function Opening({ dispatch, now }: Pick<AppProps, 'dispatch' | 'now'>) {
  return (
    <section class="opening" aria-label="Opening">
      <h1>Mindhive</h1>
      {OPENING.map((lines) => (
        <p>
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

/** A key pressed anywhere: Enter leaves the Opening at `at` while it shows; anything else does nothing. */
export function leaveOpeningByKey(state: GameState, dispatch: AppProps['dispatch'], key: string, at: number) {
  if (key === 'Enter' && showsOpening(state)) dispatch({ type: 'seeOpening', at });
}
