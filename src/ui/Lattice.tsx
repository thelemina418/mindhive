import { cellsWithin, HIVE_RADIUS, type Hive } from '../engine/engine';
import { centre, drawnAs, SIZE } from './mapGeometry';

/** The unmapped field's dot radius, in SVG units. */
const LATTICE_DOT = SIZE * 0.06;

/**
 * The unmapped field as a faint lattice: one dot at each corner of every
 * unmapped cell, drawn once where cells share it, each dimmer the further it
 * lies from the Heart, so the field fades toward the map's edge.
 */
export function Lattice({ hive }: { hive: Hive }) {
  const dots = new Map<string, [number, number]>();
  for (const cell of cellsWithin(HIVE_RADIUS)) {
    if (drawnAs(hive, cell) !== 'unmapped') continue;
    const [x, y] = centre(cell);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const [px, py] = [x + SIZE * Math.cos(a), y + SIZE * Math.sin(a)];
      // Rounded, and -0 read as 0, so a corner shared by neighbours is one dot.
      const [rx, ry] = [Math.round(px * 100) / 100 || 0, Math.round(py * 100) / 100 || 0];
      dots.set(`${rx},${ry}`, [rx, ry]);
    }
  }
  const far = Math.max(...[...dots.values()].map(([x, y]) => Math.hypot(x, y)));
  const near = Math.min(...[...dots.values()].map(([x, y]) => Math.hypot(x, y)));
  const fade = (d: number) => (far === near ? 0.3 : 0.06 + 0.3 * ((far - d) / (far - near)));
  return (
    <g class="lattice" aria-hidden="true">
      {[...dots].map(([key, [x, y]]) => (
        <circle key={key} class="lattice" cx={x.toFixed(2)} cy={y.toFixed(2)} r={LATTICE_DOT.toFixed(2)} opacity={fade(Math.hypot(x, y)).toFixed(2)} />
      ))}
    </g>
  );
}
