import { centre, corners, drawnAs, SIZE } from './mapGeometry';
import { cellsWithin, HIVE_RADIUS, keyOf, PLANET_SYMBOL, ring, shellAt, signInfo, signShellAt, type Hex, type Hive } from '../engine/engine';
import { textPresentation } from './glyph';
import { gt, lt, type Num } from '../engine/num';
import { gainLabel } from './preview';

/**
 * The map's marks of spec 10: a sealed cell's hatching, the target's trace,
 * the fog over unmapped cells and the selection outline.
 */

/** The gap between hatch lines on a sealed cell, and the target's denser gap, in SVG units. */
export const HATCH = SIZE * 0.3;
export const HATCH_TARGET = SIZE * 0.18;
/** How far the hatching reaches from a cell's centre: just inside its outline. */
const HATCH_SIZE = SIZE * 0.86;
/** The hatching's two directions, crossing. */
const HATCH_ANGLES = [Math.PI / 4, (3 * Math.PI) / 4];

/**
 * The part of the line through `(px, py)` along unit `(dx, dy)` inside a
 * flat-top hex of `size` centred on the origin, as [t0, t1], or null when it
 * misses. Each edge keeps the side its outward normal points away from.
 */
function clipToHex(px: number, py: number, dx: number, dy: number, size: number): [number, number] | null {
  let [t0, t1] = [-Infinity, Infinity];
  const apothem = (size * Math.sqrt(3)) / 2;
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (Math.PI / 3) * i;
    const [nx, ny] = [Math.cos(a), Math.sin(a)];
    const along = nx * dx + ny * dy;
    const room = apothem - (nx * px + ny * py);
    if (Math.abs(along) < 1e-9) {
      if (room < 0) return null;
    } else if (along > 0) t1 = Math.min(t1, room / along);
    else t0 = Math.max(t0, room / along);
  }
  return t1 - t0 > 1e-6 ? [t0, t1] : null;
}

/**
 * A sealed cell's cross-hatching, the engraver's dark mass: two families of
 * parallel lines `spacing` apart, clipped to the hex. Line work only, the same
 * whatever the cell's resistance.
 */
export function Hatch({ x, y, spacing }: { x: number; y: number; spacing: number }) {
  const segments: string[] = [];
  for (const angle of HATCH_ANGLES) {
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    const [mx, my] = [-dy, dx];
    const reach = Math.floor(HATCH_SIZE / spacing);
    for (let n = -reach; n <= reach; n++) {
      // Offset by half a gap, so no line runs through the centre mark.
      const off = (n + 0.5) * spacing;
      const [px, py] = [mx * off, my * off];
      const hit = clipToHex(px, py, dx, dy, HATCH_SIZE);
      if (!hit) continue;
      const [a, b] = hit;
      const f = (v: number) => v.toFixed(2);
      segments.push(`M${f(x + px + dx * a)} ${f(y + py + dy * a)}L${f(x + px + dx * b)} ${f(y + py + dy * b)}`);
    }
  }
  return <path class="hatch" d={segments.join('')} />;
}

/**
 * The target's absorbed share, a heavier stroke along its outline from the
 * top-left corner, clockwise (along the top edge first), `share` of the way
 * round (the Burin Rule: strokes, never fills).
 */
export function Trace({ x, y, share }: { x: number; y: number; share: number }) {
  const size = SIZE * 0.94;
  // Corners clockwise from the top-left (240°), round to it again.
  const at = (i: number): [number, number] => {
    const a = (Math.PI / 3) * (4 + i);
    return [x + size * Math.cos(a), y + size * Math.sin(a)];
  };
  const edges = Math.min(1, share) * 6;
  const whole = Math.floor(edges);
  const pts = Array.from({ length: whole + 1 }, (_, i) => at(i));
  const part = edges - whole;
  if (part > 1e-6) {
    const [[ax, ay], [bx, by]] = [at(whole), at(whole + 1)];
    pts.push([ax + (bx - ax) * part, ay + (by - ay) * part]);
  }
  return <polyline class="trace" data-share={share.toFixed(3)} points={pts.map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`).join(' ')} />;
}

/**
 * Fog over the unmapped cells (spec 10): a veil of ground over the lattice,
 * one hex per cell, thicker the further it lies from the Heart, so the field
 * fades toward the map's edge while its extent still shows through. The fog
 * as a whole is one control (spec 14): hovering shows its `readout`, what maps
 * it, and a click opens it in the Inspector. Its cells stay inert one by one.
 */
export function Fog({ hive, readout = null, onFog }: { hive: Hive; readout?: string | null; onFog?: () => void }) {
  const fogged = cellsWithin(HIVE_RADIUS).filter((c) => drawnAs(hive, c) === 'unmapped');
  if (!fogged.length) return null;
  const far = Math.max(...fogged.map(ring));
  const near = Math.min(...fogged.map(ring));
  const thickness = (c: Hex) => (far === near ? 0.4 : 0.25 + 0.45 * ((ring(c) - near) / (far - near)));
  return (
    <g class="fog" {...(readout ? { role: 'button', 'aria-label': readout, onClick: () => onFog?.() } : { 'aria-hidden': 'true' })}>
      {readout && <title>{readout}</title>}
      {fogged.map((c) => {
        const [x, y] = centre(c);
        return <polygon key={keyOf(c)} class="veil" points={corners(x, y, SIZE)} opacity={thickness(c).toFixed(2)} />;
      })}
    </g>
  );
}

/** The inspected cell's outline, full gold, just outside the cell: drawn outside every cell's group, so a dimmed qliphah's never dims it. */
export const Selection = ({ cell }: { cell: Hex }) => <polygon class="selection" points={corners(...centre(cell), SIZE * 1.04)} />;

/**
 * A free cell's honey/s preview while a glyph is held (#204): the change
 * placing it there would make in a focus session, at the cell's centre, a loss
 * dimmed; the best cell (`best`) engraved with a second line just inside its
 * outline (the Burin Rule).
 */
export function GainMark({ x, y, gain, best }: { x: number; y: number; gain: Num | undefined; best: boolean }) {
  return (
    <>
      {best && <polygon class="best-mark" points={corners(x, y, SIZE * 0.84)} />}
      {gain && (
        <text class={`gain-label ${lt(gain, 0) ? 'loss' : gt(gain, 0) ? 'gain' : 'none'}`} x={x.toFixed(2)} y={y.toFixed(2)} text-anchor="middle" dominant-baseline="central">
          {gainLabel(gain)}
        </text>
      )}
    </>
  );
}

/**
 * Where a locked qliphah's sanctum or averse glyph stands, as an offset from
 * its centre: a small mark toward the hex's upper-right corner, so the lock
 * keeps the centre and the two never overlap.
 */
const CORNER: readonly [number, number] = [SIZE * 0.55 * Math.cos(-Math.PI / 3), SIZE * 0.55 * Math.sin(-Math.PI / 3)];

/**
 * A qliphah's sanctum or averse glyph, dim gold: at the centre, or, on a cell
 * whose lock keeps the centre, a small mark at the top corner (class
 * `corner`). `turned` draws it upside down about its own position.
 */
export function SealedMark({ cls, x, y, corner, turned = false, children }: { cls: string; x: number; y: number; corner: boolean; turned?: boolean; children: string }) {
  const [gx, gy] = corner ? [x + CORNER[0], y + CORNER[1]] : [x, y];
  return (
    <text
      class={`${cls}${corner ? ' corner' : ''}`}
      x={gx.toFixed(2)}
      y={gy.toFixed(2)}
      transform={turned ? `rotate(180 ${gx.toFixed(2)} ${gy.toFixed(2)})` : undefined}
      text-anchor="middle"
      dominant-baseline="central"
    >
      {children}
    </text>
  );
}

/**
 * An averse shell's mark (#35, #45): its planet's or sign's glyph turned
 * upside down and dim, where a sanctum's stands upright. Gold only. On a
 * locked shell it is the small corner mark, the lock keeping the centre.
 */
export function Averse({ hive, k, x, y, corner }: { hive: Hive; k: string; x: number; y: number; corner: boolean }) {
  const planet = shellAt(hive, k);
  const sign = signShellAt(hive, k);
  if (!planet && !sign) return null;
  return (
    <SealedMark cls="averse" x={x} y={y} corner={corner} turned>
      {planet ? PLANET_SYMBOL[planet] : textPresentation(signInfo(sign!).symbol)}
    </SealedMark>
  );
}
