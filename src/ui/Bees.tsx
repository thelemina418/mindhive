/**
 * The Bees group (spec 09, The panel; ADR 0025, The panel is rows of marks
 * and bars), first in the tending panel: every bee by caste in one bar
 * (`MixBar`), and in its head the next bee, a small hex filling as it grows,
 * with the time to it (`NextBee.tsx`; spec #400). Each caste's own numbers,
 * what is wanted of it and its place in the training queue are on the row of
 * the building that trains it (`Buildings.tsx`).
 */
import type { GameState } from '../engine/engine';
import { MixBar } from './MixBar';
import { NextBeeLine } from './NextBee';

export { CasteMark, type Mark } from './CasteMark';

export function Bees({ state: s }: { state: GameState }) {
  return (
    <section class="group bees" aria-label="Bees">
      <div class="group-head">
        <h2 class="section-head">Bees</h2>
        <NextBeeLine state={s} />
      </div>
      <MixBar state={s} />
    </section>
  );
}
