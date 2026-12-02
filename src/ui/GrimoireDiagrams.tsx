/** The Grimoire's small diagrams: hexes, a row of them to the Heart, and two planets a path joins. */
import { inHue } from './ElementSymbol';

const SQRT3 = Math.sqrt(3);
/** Centre-to-corner size of a diagram hex. */
const R = 12;

/** A flat-top hex at (x, y) with an optional mark inside. */
export function Hex({ x, y, mark, heart }: { x: number; y: number; mark?: string; heart?: boolean }) {
  const points = [0, 1, 2, 3, 4, 5]
    .map((i) => `${(x + R * Math.cos((Math.PI / 3) * i)).toFixed(1)},${(y + R * Math.sin((Math.PI / 3) * i)).toFixed(1)}`)
    .join(' ');
  return (
    <g class={heart ? 'heart' : undefined}>
      <polygon class="outline" points={points} />
      {mark && (
        <text x={x} y={y} text-anchor="middle" dominant-baseline="central">
          {inHue(mark, true)}
        </text>
      )}
    </g>
  );
}

/**
 * A row of hexes from a source on the left to the Heart on the right, the
 * qi's way drawn as a line beneath (tinted once a glyph has tinted it); each
 * cell marked by `marks`, the last being the Heart.
 */
export function Row({ marks, label, tinted = false }: { marks: readonly string[]; label: string; tinted?: boolean }) {
  const step = R * 1.5 * 1.2;
  const width = step * (marks.length - 1) + 2 * R + 8;
  const y = R + 4;
  return (
    <svg class="diagram" viewBox={`0 0 ${width.toFixed(0)} ${(2 * R + 18).toFixed(0)}`} role="img" aria-label={label}>
      {marks.map((mark, i) => (
        <Hex x={R + 4 + i * step} y={y} mark={mark} heart={i === marks.length - 1} />
      ))}
      <line class={tinted ? 'qi tinted' : 'qi'} x1={R + 4} y1={2 * R + 12} x2={R + 4 + (marks.length - 1) * step} y2={2 * R + 12} />
    </svg>
  );
}

/** Two glyphs of a path's planets, touching, with the path drawn between them. */
export function PathDiagram() {
  const h = R * SQRT3;
  const sun = { x: R + 2, y: h + 2 };
  const moon = { x: R * 2.5 + 2, y: h / 2 + 2 };
  return (
    <svg class="diagram" viewBox={`0 0 ${(R * 3.5 + 4).toFixed(0)} ${(h * 1.5 + 4).toFixed(0)}`} role="img" aria-label="☉ and ☽ touching, a path between them">
      <Hex x={sun.x} y={sun.y} mark="☉" />
      <Hex x={moon.x} y={moon.y} mark="☽" />
      <line class="path" x1={sun.x} y1={sun.y} x2={moon.x} y2={moon.y} />
    </svg>
  );
}
