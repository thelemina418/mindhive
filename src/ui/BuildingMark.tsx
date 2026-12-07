/**
 * A building's mark on its cell (spec 04, UI): gold line, no hue, each kind
 * its own shape. The comb is three small hexes, a piece of honeycomb, in the
 * cell's lower right, clear of a deposit's hatches and the rally marker;
 * the fort a small crenellated keep with a gate, in the same place; the
 * spur (spec 07) an arrowhead on a shaft, pointing on; the nectary (spec 07)
 * a drop of nectar with a fleck of light in it.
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

/** The fort's keep, three merlons on top, and its gate. */
const FORT = ['0.9,5.2 0.9,1 1.8,1 1.8,2 2.25,2 2.25,1 3.15,1 3.15,2 3.6,2 3.6,1 4.5,1 4.5,5.2', '2.15,5.2 2.15,3.8 3.25,3.8 3.25,5.2'];

/** The spur's arrowhead, pointing on, and its shaft. */
const SPUR = ['2.7,0.9 4.6,4.3 2.7,3.2 0.8,4.3', '2.7,3.2 2.7,5.3'];

/** The nectary's drop, and the fleck of light in it. */
const NECTARY = ['2.7,0.9 4.3,3.4 4.1,4.6 2.7,5.3 1.3,4.6 1.1,3.4', '2.1,3.5 2.1,4.4'];

/** Each kind's lines. */
const SHAPES: Readonly<Record<BuildingKind, readonly string[]>> = {
  comb: COMB,
  fort: FORT,
  spur: SPUR,
  nectary: NECTARY,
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
