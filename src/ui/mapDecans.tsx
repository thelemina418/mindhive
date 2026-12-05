/**
 * The decans the hive map draws (#208): each lit decan, found where its
 * ruler's glyphs form its shape, as a gold line through the centres of the
 * cells forming each instance of it: a line left open, a triangle and a
 * ring closed. Quiet, beneath the paths and the qi, and never in the
 * pointer's way: the cells stay clickable, and their Inspector names them.
 * Its own module, so map highlighting (#211) stays apart from it.
 */
import { centre } from './mapGeometry';
import { decanInfo, type Hex, type LitDecan } from '../engine/engine';

/** One instance's points, `x,y x,y …`, in the order its cells stand. */
const pointsOf = (cells: readonly Hex[]): string =>
  cells
    .map(centre)
    .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ');

/** A lit decan: every instance of its shape, a line as a polyline, a triangle or ring as a polygon. */
function DecanShape({ lit }: { lit: LitDecan }) {
  const closed = decanInfo(lit.decan).shape !== 'line';
  return (
    <g class="decan" data-decan={lit.decan}>
      {lit.shapes.map((cells, i) => (closed ? <polygon key={i} points={pointsOf(cells)} /> : <polyline key={i} points={pointsOf(cells)} />))}
    </g>
  );
}

/** Every lit decan, in zodiac order, in one group beneath what the map draws over it. */
export function Decans({ decans }: { decans: readonly LitDecan[] }) {
  if (decans.length === 0) return null;
  return (
    <g class="decans" aria-hidden="true">
      {decans.map((lit) => (
        <DecanShape key={lit.decan} lit={lit} />
      ))}
    </g>
  );
}
