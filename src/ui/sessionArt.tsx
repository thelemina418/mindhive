/** The session's drawn marks, shared by its control (`SessionBar.tsx`) and the Begin focus sheet (`BeginFocusDialog.tsx`). */

/** A breather: a cup, steaming. */
export function Cup() {
  return (
    <svg class="cup" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2 5.5h9v4.5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3zM11 6.5h1.5a1.75 1.75 0 0 1 0 3.5H11M5 1.25v2M8 1.25v2" />
    </svg>
  );
}

/** A length's figure where it has no number: a rule to write one on (`blank`), or a line that runs on with no end (`on`, untimed). */
export function LengthMark({ mark }: { mark: 'blank' | 'on' }) {
  return (
    <svg class="length-mark" viewBox="0 0 28 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
      <path d={mark === 'blank' ? 'M5 13H23' : 'M3 8H24M19.5 3.5L24 8L19.5 12.5'} />
    </svg>
  );
}
