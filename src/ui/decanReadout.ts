/** The decans as the Inspector reads them (#208): found, not bought, so only where they are lit. Pure. */
import { decanInfo, decansAt, PLANET_SYMBOL, shapeShare, signInfo, type Decan, type GameState, type Hex } from '../engine/engine';
import { multiplierReadout } from './format';

/** A decan's name, `♈ II`: its sign's glyph and its numeral. */
export const decanName = (decan: Decan): string => `${signInfo(decanInfo(decan).sign).symbol} ${decanInfo(decan).numeral}`;

/**
 * The line of a glyph's cell that forms the shape of one or more lit decans:
 * `Decans ♈ I · ♌ III lit · ♂ qi ×3 through here`, the factor its planet's qi
 * takes on a route through this cell (ADR 0004: one planet's decans sum).
 * Null where no decan is lit. A cell holds one glyph, so its decans share a ruler.
 */
export function decanLine(state: GameState, cell: Hex): string | null {
  const decans = decansAt(state, cell);
  const first = decans[0];
  if (first === undefined) return null;
  const factor = decans.reduce((f, d) => f + shapeShare(decanInfo(d).shape), 1);
  const p = PLANET_SYMBOL[decanInfo(first).ruler];
  return `Decans ${decans.map(decanName).join(' · ')} lit · ${p} qi ${multiplierReadout(factor)} through here`;
}
