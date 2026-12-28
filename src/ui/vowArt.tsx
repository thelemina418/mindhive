/**
 * The vows' icons (#586), as the Hero abilities' are drawn (`abilityArt.tsx`):
 * in a 100-unit box, inside a circle of 32, in the ink of the words beside
 * them. Adamant, a cut gem, for ground that closes again; Vigil, a candle
 * kept burning, for a shell awake sooner; Ascesis, a bowl and one drop, for a
 * brood kept small. Decoration: the words beside it name the vow.
 */
import type { VowId } from '../engine/engine';

const ICONS: Readonly<Record<VowId, preact.JSX.Element>> = {
  adamant: (
    <>
      <path d="M-17,-23 H17 L30,-6 L0,29 L-30,-6Z M-30,-6 H30" />
      <path class="solid" d="M-10,-6 H10 L0,24Z" />
    </>
  ),
  vigil: (
    <>
      <path class="solid" d="M0,-34 C9,-24 12,-18 8,-11 C5,-6 -5,-6 -8,-11 C-12,-18 -6,-22 0,-34Z" />
      <path d="M0,-7 V2 M-24,27 H24" />
      <path class="solid" d="M-11,3 C-6,7 -4,3 0,4 C5,5 6,1 11,3 V24 H-11Z" />
    </>
  ),
  ascesis: (
    <>
      <path d="M-29,1 H29 C28,16 17,25 0,25 C-17,25 -28,16 -29,1Z M-10,29 H10" />
      <path class="solid" d="M0,-31 C6,-23 9,-19 9,-14 A9,9 0 0 1 -9,-14 C-9,-19 -6,-23 0,-31Z" />
    </>
  ),
};

export const VowMark = ({ vow }: { vow: VowId }) => <g class="ability-mark">{ICONS[vow]}</g>;

/** The icon alone, on a line of words. */
export const VowSign = ({ vow }: { vow: VowId }) => (
  <svg class="vow-sign" viewBox="-36 -36 72 72" aria-hidden="true">
    <VowMark vow={vow} />
  </svg>
);

/** Any vow: a cord tied, for a hive bound (#591). */
export const BoundSign = () => (
  <svg class="vow-sign" viewBox="-36 -36 72 72" aria-hidden="true">
    <g class="ability-mark">
      <path d="M-4,-6 C-14,-26 -34,-24 -32,-8 C-31,4 -14,2 -4,-6 M4,-6 C14,-26 34,-24 32,-8 C31,4 14,2 4,-6 M-4,0 L-20,27 M4,0 L20,27" />
      <circle class="solid" cy="-4" r="8" />
    </g>
  </svg>
);
