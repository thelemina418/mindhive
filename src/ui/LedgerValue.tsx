import type { ComponentChildren } from 'preact';

/** A number in the ledger (spec 16): at its own width, in tabular figures, set straight after its label. */
export const Value = ({ children }: { children: string }) => <span class="value">{children}</span>;

/**
 * The widest a ledger value draws (spec 14): as many characters as `fmt`'s
 * longest output (`e1.79e308`), in the widest figures.
 */
export const WIDEST = 'e8.88e888';

/**
 * A ledger number that holds still (spec 16): its text, `tail` after the
 * value, with the same text at the value's widest (`WIDEST`) laid unseen under
 * it, so the spare width falls at the number's end. A number gaining a digit, or
 * turning to `1.23e45`, moves nothing beside it and leaves no gap inside its entry.
 */
export const Held = ({ value, head = '', tail = '', children }: { value: string; head?: string; tail?: string; children?: ComponentChildren }) => (
  <span class="number steady" data-widest={`${head}${WIDEST}${tail}`}>
    <span>
      {head}
      <Value>{value}</Value>
      {tail}
      {children}
    </span>
  </span>
);
