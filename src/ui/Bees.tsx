/**
 * The Bees group (spec 09, The panel; ADR 0025, The panel is rows of marks
 * and bars), first in the tending panel: every bee by caste in one bar
 * (`MixBar`), and in its head the next bee, a small hex filling as it grows,
 * with the time to it (`NextBee.tsx`; spec #400). Under the bar, the
 * training queue: the next bees to train (`TrainingQueue.tsx`; #521). Each
 * caste's own numbers and what is wanted of it are on the row of the
 * building that trains it (`Buildings.tsx`).
 */
import type { Action, GameState } from '../engine/engine';
import { MixBar } from './MixBar';
import { NextBeeLine } from './NextBee';
import { sender } from './send';
import { TrainingQueue } from './TrainingQueue';

export { CasteMark, type Mark } from './CasteMark';

export function Bees({ state: s, dispatch, now }: { state: GameState; dispatch: (action: Action) => void; now: () => number }) {
  return (
    <section class="group bees" aria-label="Bees">
      <div class="group-head">
        <h2 class="section-head">Bees</h2>
        <NextBeeLine state={s} />
      </div>
      <MixBar state={s} />
      <TrainingQueue state={s} send={sender(s, dispatch, now)} />
    </section>
  );
}
