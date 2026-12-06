/**
 * A building's mark on its cell (spec 04, UI): gold line, no hue, each kind
 * its own shape. The comb is three small hexes, a piece of honeycomb, in the
 * cell's lower right, clear of a deposit's hatches and the rally marker.
 * `data-building` names the kind; while it engraves itself, `data-engraving`
 * names it too, and its lines draw in (buildings.css). Never a `notch`.
 */
import type { BuildingKind } from '../engine/engine';

/** A pointy-top hex's corners around (`x`, `y`), radius `r`. */
const hexAt = (x: number, y: number, r: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(x + Math.cos(a) * r).toFixed(2)},${(y + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');

/** The comb's three hexes, side by side as honeycomb lies. */
const COMB = [hexAt(1.6, 4.2, 1.5), hexAt(4.2, 4.2, 1.5), hexAt(2.9, 1.95, 1.5)];

/** Each kind's lines. */
const SHAPES: Readonly<Record<BuildingKind, readonly string[]>> = {
  comb: COMB,
  // The fort's shape comes with the fort.
  fort: [],
};

export function BuildingMark({ kind, engraving }: { kind: BuildingKind; engraving: boolean }) {
  return (
    <g class={`building ${kind}`} data-building={kind} data-engraving={engraving ? kind : undefined}>
      {SHAPES[kind].map((points) => (
        <polygon key={points} points={points} pathLength={1} />
      ))}
    </g>
  );
}
