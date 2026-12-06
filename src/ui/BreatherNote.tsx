import type { GameState } from '../engine/engine';
import { timer } from './SessionBar';

/**
 * The calm screen while a breather runs (spec 03, Breather): `Step away. The
 * hive plays on. 9:41`, the time left counting down. Recovered from the game
 * as built's `BreatherNote` (the Begin sheet's breather line) and given the
 * breather's own screen; the way back early, `Return early`, is in the
 * session bar. Nothing outside a breather.
 */
export function BreatherNote({ state: s }: { state: GameState }) {
  const b = s.breather;
  if (s.session.mode !== 'breather' || !b) return null;
  return (
    <section class="breather-note" aria-label="Breather">
      <p>
        Step away. The hive plays on. <span role="timer">{timer(Math.max(0, b.length - b.elapsed))}</span>
      </p>
    </section>
  );
}
