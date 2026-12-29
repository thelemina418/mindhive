/**
 * The vow's mark (#591, #623): a cord tied, for a hive bound, drawn as the
 * Hero abilities' are (`abilityArt.tsx`): in a 100-unit box, inside a circle
 * of 32, in the ink of the words beside it. Decoration: the words name it.
 */
export const BoundMark = () => (
  <g class="ability-mark">
    <path d="M-4,-6 C-14,-26 -34,-24 -32,-8 C-31,4 -14,2 -4,-6 M4,-6 C14,-26 34,-24 32,-8 C31,4 14,2 4,-6 M-4,0 L-20,27 M4,0 L20,27" />
    <circle class="solid" cy="-4" r="8" />
  </g>
);

/** The mark alone, on a line of words. */
export const BoundSign = () => (
  <svg class="vow-sign" viewBox="-36 -36 72 72" aria-hidden="true">
    <BoundMark />
  </svg>
);
