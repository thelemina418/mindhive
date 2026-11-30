import type { ReadonlySignal } from '@preact/signals';

export interface ElsewhereProps {
  /** True while this tab holds the hive. */
  held: ReadonlySignal<boolean>;
  /** Re-reads the save and takes the hive back. */
  useHere: () => void;
}

/** Covers a frozen tab: another tab holds the hive (ADR 0009). It sits over the page and takes no layout space. */
export function Elsewhere({ held, useHere }: ElsewhereProps) {
  if (held.value) return null;
  return (
    <div class="elsewhere" role="dialog" aria-modal="true" aria-label="Open in another tab">
      <p>
        Open in another tab ·{' '}
        <button type="button" onClick={useHere}>
          Use here
        </button>
      </p>
    </div>
  );
}
