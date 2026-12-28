/**
 * That the hive is on another shell than it was (#606): once the other hive
 * has taken over in a session, both as cells, where the hive is now, why,
 * and how long ago, with what is left on the first shell. In the
 * Inspector's block, at its size, so it covers no cell and moves nothing;
 * it waits there until it is closed or a cell is pressed (`App.tsx`), for
 * whoever comes back from another view or another window. The return report
 * tells it once the session is over.
 */
import { shellOf, tookOver, within, type GameState } from '../engine/engine';
import { HiveCell } from './HiveCell';
import { wholeMinutes } from './format';

/** How long ago, in words: `just now`, `4 min ago`. */
const agoWords = (seconds: number): string => (seconds < 60 ? 'just now' : `${wholeMinutes(seconds)} min ago`);

export function Moved({ state: s, onClose }: { state: GameState; onClose: () => void }) {
  const over = tookOver(s);
  if (over === null) return null;
  const was = shellOf(over.was);
  return (
    <section class="inspector moved" role="status" aria-label="The hive has moved">
      <div class="moved-pair">
        <HiveCell state={over.was} />
        <svg class="moved-arrow" viewBox="0 0 24 12" aria-hidden="true">
          <path d="M1 6H22M17 1l5 5-5 5" />
        </svg>
        <HiveCell state={s} />
      </div>
      <div class="moved-told">
        <h2>Now at {within(shellOf(s))}</h2>
        <p>
          {over.left === 0 ? `Every cell of ${within(was)} is taken` : `The heart of ${within(was)} has fallen`}, so the other hive took over <b>{agoWords(over.ago)}</b>.
        </p>
        {over.left > 0 && <p class="soft">{`${over.left} ${over.left === 1 ? 'cell' : 'cells'} there still to take, once swapped back.`}</p>}
      </div>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </section>
  );
}
