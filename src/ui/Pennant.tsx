/**
 * The pennant (ADR 0025, Push becomes Aim): the beeline's sign, a small
 * drawn flag on a staff, before the word on every control that draws or
 * aims along the beeline (spec 04, The beeline). It is drawn in the ink of the words beside it and says nothing by
 * itself: the control's word names it. `PENNANT` is the same figure's line,
 * for the pennant on the beeline's last cell on the map, which places it in its cell itself
 * (`frontArt.tsx`).
 */

/** The pennant's line in a 14-unit box: the staff, then the flag from its head, notched at the fly. */
export const PENNANT = 'M3 13V1.5M3 2h8l-2.5 2.5L11 7H3';

export function Pennant() {
  return (
    <svg class="pennant" viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">
      <path d={PENNANT} />
    </svg>
  );
}
