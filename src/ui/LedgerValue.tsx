/**
 * A number in the ledger, in a fixed width sized to `fmt`'s longest output
 * (spec 14): honey gaining a digit, or turning to `1.23e45`, moves nothing beside it.
 */
export const Value = ({ children }: { children: string }) => <span class="value">{children}</span>;
