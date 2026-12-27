/**
 * The Works as the map draws them (spec 09, Works; DESIGN.md, the map): the
 * hive's side of what a class is on the shell's, a shape laid in the ground of its
 * cell under every other mark, so it is told from afar and takes no mark's
 * place. In outline while it is built, filled from its foot as far as the
 * work has landed, and whole once it stands. The same shapes stand before
 * their names off the map.
 */
import type { WorkKind } from '../engine/engine';
import { f2 } from './mapArt';

/** A Yard's wedge toward the side at `i` × 60°: it works outward. */
function wedge(i: number): string {
  const a = (Math.PI / 3) * i;
  const at = (along: number, over: number): string => `${f2(Math.cos(a) * along - Math.sin(a) * over)} ${f2(Math.sin(a) * along + Math.cos(a) * over)}`;
  return `M${at(4.7, -2.6)}L${at(7.6, 0)}L${at(4.7, 2.6)}Z`;
}

/** Each kind's shape round the cell's middle. */
const SHAPES: Readonly<Record<WorkKind, string>> = {
  // A round-headed barn.
  granary: 'M-5.4 3.2V-2.4C-5.4 -5.8 -2.8 -7.6 0 -7.6C2.8 -7.6 5.4 -5.8 5.4 -2.4V3.2Z',
  // Six wedges, one toward each cell beside it.
  yard: Array.from({ length: 6 }, (_, i) => wedge(i)).join(''),
  // Two towers with roofs, and the gate between them.
  gatehouse: 'M-7.2 3.2V-3.9L-5 -7.2L-2.8 -3.9V-1.6H2.8V-3.9L5 -7.2L7.2 -3.9V3.2Z',
  // A battlement.
  rampart: 'M-7.6 3.2V-5.2H-4.5V-2.7H-1.55V-5.2H1.55V-2.7H4.5V-5.2H7.6V3.2Z',
  // A ditch dug to and fro.
  trench: 'M-7.8 -4.6L-5.2 -1.9L-2.6 -4.6L0 -1.9L2.6 -4.6L5.2 -1.9L7.8 -4.6V-0.6L5.2 2.1L2.6 -0.6L0 2.1L-2.6 -0.6L-5.2 2.1L-7.8 -0.6Z',
  // One tall point.
  spire: 'M-4.6 3.2L0 -8.8L4.6 3.2Z',
};

/** The shapes' head and foot, which the filling rises between. */
const [HEAD, FOOT] = [-8.8, 6.6];

/** A Work in its cell's ground, `built` of it (0–1) done: whole at 1. `id` names its filling, one a cell. */
export function WorkGround({ kind, built, id }: { kind: WorkKind; built: number; id: string }) {
  const d = SHAPES[kind];
  const stands = built >= 1;
  const top = FOOT - (FOOT - HEAD) * built;
  return (
    <g class={stands ? 'work' : 'work under-way'} data-work={kind} data-built={built.toFixed(2)}>
      {!stands && (
        <clipPath id={id}>
          <rect x={-10} y={f2(top)} width={20} height={f2(FOOT - top)} />
        </clipPath>
      )}
      {built > 0 && <path class="laid" d={d} clip-path={stands ? undefined : `url(#${id})`} />}
      <path class="shape" d={d} />
    </g>
  );
}

/** A Work's shape alone, for a drawing that has its own `svg`. */
export const WorkShape = ({ kind }: { kind: WorkKind }) => <path class="work-shape" d={SHAPES[kind]} />;

/** A Work's shape alone, before its name. */
export function WorkMark({ kind }: { kind: WorkKind }) {
  return (
    <svg class="work-mark" viewBox="-9 -9 18 18" aria-hidden="true">
      <path d={SHAPES[kind]} />
    </svg>
  );
}
