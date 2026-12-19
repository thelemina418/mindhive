/**
 * The pennant (ADR 0025): the rally marker's mark, on the map and on every
 * control that sets it. One figure, a staff and a swallow-tailed flag, in a
 * 14-unit box: `PENNANT` is its line, for a drawing that places it itself
 * (the map's cell), and `Pennant` the small mark a control or a row carries.
 * Drawn, never read out: the control's own words name it.
 */

/** The pennant's line in a 14-unit box: the staff, then the flag from its head, notched at the fly. */
export const PENNANT = 'M3 13V1.5M3 2H11L8.5 4.5L11 7H3';

/** The pennant as a small mark, in the ink of what carries it. */
export function Pennant() {
  return (
    <svg class="pennant" viewBox="0 0 14 14" aria-hidden="true">
      <path d={PENNANT} />
    </svg>
  );
}
