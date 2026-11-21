import type { ReadonlySignal } from '@preact/signals';

export interface StaleNoticeProps {
  /** True once this tab's save was refused because another tab saved newer. */
  stale: ReadonlySignal<boolean>;
  /** Reloads the page, which loads the newest save. */
  reload: () => void;
}

/** Shown when another tab holds a newer save; this tab no longer writes. */
export function StaleNotice({ stale, reload }: StaleNoticeProps) {
  if (!stale.value) return null;
  return (
    <p class="stale" role="status">
      Newer save in another tab ·{' '}
      <button type="button" onClick={reload}>
        Reload
      </button>
    </p>
  );
}
