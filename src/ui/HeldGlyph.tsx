import type { Signal } from '@preact/signals';

/** Where a mouse or pen pointer is, in the page's client coordinates. */
export interface Pointer {
  readonly x: number;
  readonly y: number;
}

export interface HeldGlyphProps {
  /** The pointer it follows; read here alone, so a move redraws the held glyph and nothing else. */
  pointer: Signal<Pointer | null>;
  /** The planet's symbol, or a sigil's mark. */
  symbol: string;
  /** The honey change placing it on the cell under it would make (`+78%`), or null over no such cell. */
  change: string | null;
}

/**
 * The held glyph (spec 12): a glyph picked up or dragged, drawn at the pointer
 * as it moves, with the honey change of placing it on the cell beneath beside
 * it. Nothing is drawn until a mouse or pen has moved, and a touch forgets
 * where it was, so on touch the glyph stays inset where it was picked up.
 */
export function HeldGlyph({ pointer, symbol, change }: HeldGlyphProps) {
  const at = pointer.value;
  if (!at) return null;
  return (
    <div class="held" aria-hidden="true" style={`transform: translate(${at.x}px, ${at.y}px)`}>
      <span class="held-symbol">{symbol}</span>
      {change && <span class={`held-change ${change.startsWith('−') ? 'loss' : 'gain'}`}>{change}</span>}
    </div>
  );
}
