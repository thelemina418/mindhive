/**
 * The small drawings of the Buildings group (ADR 0025, The panel is rows of
 * marks and bars): a kind's map mark at a row's size, and the honey a price
 * is paid in. Each is drawn, never read out: the row or button it stands in
 * says it in words to a screen reader.
 */
import type { BuildingKind } from '../engine/engine';
import { hexAt, Sign } from './mapArt';

/** A building's mark as the map draws it on a cell (`Sign`), its planet's symbol, in the ink of what it stands on. */
export function KindMark({ kind }: { kind: BuildingKind }) {
  return (
    <svg class="sign-mark" viewBox="-4.4 -4.4 8.8 8.8" aria-hidden="true">
      <Sign kind={kind} />
    </svg>
  );
}

/** Honey, before a price: one cell of comb, filled with it. */
export function HoneyMark() {
  return (
    <svg class="honey-mark" viewBox="-6 -6 12 12" aria-hidden="true">
      <polygon points={hexAt(0, 0, 4.9)} />
    </svg>
  );
}
