/**
 * A pollen cell's mark (spec 09, Pollen; `DESIGN.md`, the map; #485): a
 * flower of five petals in the cell's middle, where no other thing of the
 * shell's six-sided ground has five of anything. Quiet out of the scouts'
 * reach, pale within it, and full of honey's hue while scouts bring pollen
 * from it. Its drawing is `PollenMark`'s too, off the map. Styled in
 * map-classes.css and goods.css.
 */
import type { PollenReach } from './mapReading';

/** One petal, pointing up from the middle, about 3.6 map units long. */
const PETAL = 'M0 -0.7C-1.9 -1.5 -1.7 -4 0 -4C1.7 -4 1.9 -1.5 0 -0.7Z';
const TURNS = [0, 72, 144, 216, 288];

const Petals = () => (
  <>
    {TURNS.map((turn) => (
      <path key={turn} d={PETAL} transform={`rotate(${turn})`} />
    ))}
    <circle r={0.95} />
  </>
);

/** On a cell of the hive's own it is small, over what stands in the middle. */
export const Flower = ({ reach, held = false }: { reach: PollenReach; held?: boolean }) => (
  <g class="flower" data-pollen={reach} data-held={held || undefined} transform={held ? 'translate(0 -5.6) scale(0.6)' : undefined}>
    <Petals />
  </g>
);

/** Pollen as something the hive has: the flower at the size of honey's cell (`goodsArt.tsx`). */
export const PollenMark = () => (
  <svg class="goods pollen-mark" viewBox="-4.4 -4.5 8.8 8.8" aria-hidden="true">
    <Petals />
  </svg>
);
