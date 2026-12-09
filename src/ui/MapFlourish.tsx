/**
 * One flourish's overlay on the map (`flourish.ts`): under 600 ms, never
 * looping, never a flash. A cell changing side: the old side's ground recedes
 * from the edge it was taken across toward the far edge. A building lost: its
 * silhouette swells and fades. Her heart falling: a ring widens from it as her
 * sigil sinks. A building raised rises on its cell (`Building`'s `rising`), so
 * it draws no overlay. Under reduced motion map.css draws none of them.
 */
import { centre, R } from './geometry';
import { EDGES, type Flourish } from './flourish';
import { Building, hex, Sigil } from './mapArt';

const WHOLE = hex(1);

export function FlourishMark({ f, at, was, sigil }: { f: Flourish; at: string; was: string | null; sigil: readonly string[] }) {
  if (f.kind === 'taken' || f.kind === 'retaken') {
    // The far edge from the one it was taken across, the point the old ground recedes to.
    const [dq, dr] = EDGES[f.edge < 0 ? 3 : (f.edge + 3) % 6]!;
    const far = centre({ q: dq, r: dr });
    const [fx, fy] = [far.x / 2, far.y / 2];
    return (
      <g transform={at} class="fl" data-flourish={f.kind}>
        <g transform={`translate(${fx.toFixed(2)} ${fy.toFixed(2)})`}>
          <g class="fl-recede">
            <polygon class={was === null ? 'was comb' : 'was mass'} transform={`translate(${(-fx).toFixed(2)} ${(-fy).toFixed(2)})`} points={WHOLE} style={was === null ? undefined : { fill: was, stroke: was }} />
          </g>
        </g>
      </g>
    );
  }
  if (f.kind === 'lost' && f.building) {
    return (
      <g transform={at} class="fl" data-flourish="lost">
        <g class="fl-lost">
          <Building kind={f.building} ghost />
        </g>
      </g>
    );
  }
  if (f.kind === 'heart') {
    return (
      <g transform={at} class="fl" data-flourish="heart">
        <circle class="fl-ring" r={R * 0.9} />
        <g class="fl-sink shell-heart">
          <Sigil strokes={sigil} size={R * 1.5} width={1.05} />
        </g>
      </g>
    );
  }
  return null;
}
