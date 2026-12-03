/**
 * The finale (spec 08, #53): the first time a Stone is made, the whole screen
 * gives way to one engraved image of the completed Stone and the line
 * `The Stone is made.` No buttons and no other text; a click or any key
 * leaves it, for good. Gold and ground only.
 */
import { showsFinale, STAGES, type GameState } from '../engine/engine';
import { StoneMark } from './Stone';
import type { AppProps } from './appProps';

/** The finale screen; a click anywhere on it dispatches `seeFinale`. */
export function Finale({ dispatch, now }: Pick<AppProps, 'dispatch' | 'now'>) {
  return (
    <section class="finale" onClick={() => dispatch({ type: 'seeFinale', at: now() })}>
      <svg class="finale-stone" viewBox="-50 -50 100 100" aria-hidden="true">
        <circle class="finale-ring" r={46} />
        <StoneMark x={0} y={0} r={40} stages={STAGES.length} />
      </svg>
      <p>The Stone is made.</p>
    </section>
  );
}

/** A key pressed anywhere: leaves the finale at `at` while it shows, and does nothing otherwise. */
export function leaveFinaleByKey(state: GameState, dispatch: AppProps['dispatch'], at: number) {
  if (showsFinale(state)) dispatch({ type: 'seeFinale', at });
}
