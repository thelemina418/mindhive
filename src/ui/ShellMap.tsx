/**
 * The map (spec 02, Drawing it): Lilith's ground and the hive's on one plate.
 * Held ground is engraved, a double gold line; the shell's is broken, dim,
 * inverted line work. A deposit carries one hatch for ×4 and two for ×8.
 * Lilith's heart is marked from the first frame. Clicking a cell selects it
 * for the Inspector; the selected cell is drawn inset.
 */
import type { Signal } from '@preact/signals';
import { HEART, LILITH_HEART, mapCells, type GameState, type Place } from '../engine/engine';
import { cellLine } from './inspect';

/** A cell's radius, centre to corner, in map units. */
const R = 10;
const SQRT3 = Math.sqrt(3);

/** A pointy-top hex's six corners around the origin, scaled by `k`. */
const hex = (k: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(Math.cos(a) * R * k).toFixed(2)},${(Math.sin(a) * R * k).toFixed(2)}`;
  }).join(' ');

const OUTLINE = hex(0.96);
const INNER = hex(0.72);
const INSET = hex(0.84);
const CORE = hex(0.44);

const centre = ({ q, r }: Place) => ({ x: R * SQRT3 * (q + r / 2), y: R * 1.5 * r });

const PLACES = mapCells();
const XS = PLACES.map((p) => centre(p).x);
const YS = PLACES.map((p) => centre(p).y);
const PAD = R * 1.2;
const VIEW = [Math.min(...XS) - PAD, Math.min(...YS) - PAD, Math.max(...XS) - Math.min(...XS) + 2 * PAD, Math.max(...YS) - Math.min(...YS) + 2 * PAD]
  .map((n) => n.toFixed(2))
  .join(' ');

/** A deposit's hatches: short engraved strokes across the cell, one for ×4 and two for ×8. */
function Hatches({ count }: { count: number }) {
  const offsets = count === 2 ? [-2.2, 2.2] : count === 1 ? [0] : [];
  return (
    <>
      {offsets.map((d) => (
        <line key={d} class="hatch" x1={-4 + d} y1={4} x2={4 + d} y2={-4} />
      ))}
    </>
  );
}

export interface ShellMapProps {
  state: GameState;
  selected: Signal<string | null>;
}

export function ShellMap({ state, selected }: ShellMapProps) {
  return (
    <svg class="map" viewBox={VIEW} role="group" aria-label="The map">
      {PLACES.map((p) => {
        const cell = state.map.cells[p.key];
        if (!cell) return null;
        const { x, y } = centre(p);
        const held = cell.side === 'hive';
        const hatches = cell.yield === 8 ? 2 : cell.yield === 4 ? 1 : 0;
        return (
          <g
            key={p.key}
            data-cell={p.key}
            class={held ? 'cell held' : 'cell shell'}
            transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
            role="button"
            aria-label={cellLine(state, p.key)}
            aria-pressed={selected.value === p.key}
            onClick={() => (selected.value = p.key)}
          >
            <polygon class="ground" points={OUTLINE} />
            {held && <polygon class="engraving" points={INNER} />}
            {p.key === HEART && <polygon class="heart" points={CORE} />}
            {p.key === LILITH_HEART && (
              <g class="lilith-heart">
                <polygon points={INNER} />
                <polygon points={CORE} />
              </g>
            )}
            <Hatches count={hatches} />
            {selected.value === p.key && <polygon class="inset" points={INSET} />}
          </g>
        );
      })}
    </svg>
  );
}
