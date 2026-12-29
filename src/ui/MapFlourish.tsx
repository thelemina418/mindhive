/**
 * One flourish's overlay on the map (`flourish.ts`; ADR 0025, Won and
 * lost): under 600 ms, never looping, never a flash. A cell taken: the
 * ground it had is drawn back over it and drawn off from the striking edge
 * across, so the cell turns honey that way, and one ring in honey goes out
 * from it. A cell lost: the honey it had is drawn off from the side the shell's husk
 * came, so it drains to its hue, with no ring. A building raised a level: its
 * planet's symbol swells from the Heart, over its sun, and fades. The shell's heart
 * falling: a ring widens from it as its sigil sinks. A comb raised a level: its workers, five dots from round the
 * cell, go into it and are gone. Under reduced motion map-motion.css draws none of them.
 */
import { R } from './geometry';
import type { Flourish } from './flourish';
import { CELL, hex, Sigil, Sign } from './mapArt';

/** The id of the clip a cell's ground is drawn inside: one cell's hexagon round its centre (`CellClip`, once a map). */
export const CELL_CLIP = 'cell-clip';

/** The clip itself, for the map's `defs`. */
export function CellClip() {
  return (
    <clipPath id={CELL_CLIP}>
      <polygon points={CELL} />
    </clipPath>
  );
}

const OUT = hex(1.02);

/** Where a comb's workers start from as they go into it: five points round the cell, inside its wall. */
const INTO: readonly (readonly [number, number])[] = [0, 72, 144, 216, 288].map((deg) => [+(Math.sin((deg * Math.PI) / 180) * R * 0.7).toFixed(2), +(-Math.cos((deg * Math.PI) / 180) * R * 0.7).toFixed(2)] as const);

/** `was` is the ground a cell that changed side had: its fill. */
export function FlourishMark({ f, at, sigil, was }: { f: Flourish; at: string; sigil: readonly string[]; was?: string }) {
  if (f.kind === 'taken' || f.kind === 'retaken') {
    return (
      <g transform={at} class="fl" data-flourish={f.kind} data-edge={f.edge < 0 ? undefined : f.edge}>
        <g clip-path={`url(#${CELL_CLIP})`}>
          {/* Turned so the edge the change came across is at its right: the old ground leaves from there. */}
          <g transform={`rotate(${Math.max(0, f.edge) * 60})`}>
            <rect class="fl-wipe" x={-R} y={-R} width={2 * R} height={2 * R} style={{ fill: was }} />
          </g>
        </g>
        {f.kind === 'taken' && <polygon class="fl-out" points={OUT} />}
      </g>
    );
  }
  if (f.kind === 'raised' && f.building) {
    return (
      <g transform={at} class="fl" data-flourish="raised">
        {/* The Heart's own ground under the sign, so it stands for the sun while it shows. */}
        <g class="fl-raised">
          <polygon class="fl-ground" points={hex(0.92)} />
          <g class="fl-sign building">
            <Sign kind={f.building} />
          </g>
        </g>
      </g>
    );
  }
  if (f.kind === 'comb') {
    return (
      <g transform={at} class="fl" data-flourish="comb">
        {INTO.map(([dx, dy], i) => (
          <circle key={i} class="fl-into" r={0.55} style={{ '--dx': `${dx}px`, '--dy': `${dy}px` }} />
        ))}
      </g>
    );
  }
  if (f.kind === 'heart') {
    return (
      <g transform={at} class="fl" data-flourish="heart">
        <circle class="fl-ring" r={R * 0.9} />
        <g class="fl-sink shell-heart">
          <Sigil strokes={sigil} size={R * 0.62} width={0.42} />
        </g>
      </g>
    );
  }
  return null;
}
