import type { Action, GameState } from '../engine/engine';
import { timer } from './format';
import { PlanetRow } from './PlanetRow';

export interface BreatherNoteProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The calm screen while a breather runs (spec 03, Breather): `Step away. The
 * hive plays on. 9:41`, the time left counting down, and `Return early`. It
 * stands in for the whole screen, the hive's map and ledger with it: the
 * player is told to leave the screen, not watch it. Recovered from the game
 * as built's `BreatherNote` (the Begin sheet's breather line). The planet
 * row stays beneath it, read only: there is no Inspector here. Nothing
 * outside a breather.
 */
export function BreatherNote({ state: s, dispatch, now }: BreatherNoteProps) {
  const b = s.breather;
  if (s.session.mode !== 'breather' || !b) return null;
  return (
    <main class="breather-note" aria-label="Breather">
      <p>
        Step away. The hive plays on. <span role="timer">{timer(Math.max(0, b.length - b.elapsed))}</span>
      </p>
      <button type="button" onClick={() => dispatch({ type: 'endBreather', at: now() })}>
        Return early
      </button>
      <PlanetRow state={s} />
    </main>
  );
}
