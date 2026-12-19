/**
 * The pennant (ADR 0025, Push becomes Aim): the rally marker's sign, a small
 * drawn flag on a staff, before the word on every control that sets the
 * marker. It is drawn in the ink of the words beside it and says nothing by
 * itself: the control's word names it.
 */
export function Pennant() {
  return (
    <svg class="pennant" viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">
      <path d="M3 13V1.5M3 2h8l-2.5 2.5L11 7H3" />
    </svg>
  );
}
