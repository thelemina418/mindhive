/**
 * The Works as the map draws them (spec 09, Works; DESIGN.md, the map): the
 * hive's side of what a class is on the shell's, a shape laid in the ground of its
 * cell under every other mark, so it is told from afar and takes no mark's
 * place. In outline while it is built, filled from its foot as far as the
 * work has landed, and whole once it stands. The same shapes stand before
 * their names off the map.
 */
import type { WorkKind } from '../engine/engine';
import { corner, f2 } from './mapArt';

/** Each kind's shape round the cell's middle. */
const SHAPES: Readonly<Record<WorkKind, string>> = {
  // A store round the inside of a cell.
  granary: 'M0 -8.4L7.27 -4.2V4.2L0 8.4L-7.27 4.2V-4.2ZM0 -5.4L-4.68 -2.7V2.7L0 5.4L4.68 2.7V-2.7Z',
  // Two towers with roofs, and the gate between them.
  gatehouse: 'M-7.2 3.2V-3.9L-5 -7.2L-2.8 -3.9V-1.6H2.8V-3.9L5 -7.2L7.2 -3.9V3.2Z',
  // A throwing arm on its frame, a shot in its cup.
  onager: 'M-7.6 3.2V0.9H-4.2L-0.9 -3.2L-6.2 -0.6L-7.2 -2.6L2.9 -7.5A2.7 2.7 0 1 1 4.7 -4.5L2.1 -3.2L4.9 0.9H7.6V3.2Z',
  // A ditch dug to and fro.
  trench: 'M-7.8 -4.6L-5.2 -1.9L-2.6 -4.6L0 -1.9L2.6 -4.6L5.2 -1.9L7.8 -4.6V-0.6L5.2 2.1L2.6 -0.6L0 2.1L-2.6 -0.6L-5.2 2.1L-7.8 -0.6Z',
  // One tall point.
  spire: 'M-4.6 3.2L0 -8.8L4.6 3.2Z',
  // A pillar with a point of its own, on a step.
  obelisk: 'M-5.2 3.2V1H5.2V3.2ZM-2.9 0.2L-2.2 -4.6H2.2L2.9 0.2ZM-2.1 -5.4L0 -8.8L2.1 -5.4Z',
};

/** How large each shape is drawn at the head of a cell, over its bees, and where its middle is. */
const AT_HEAD: Readonly<Record<Exclude<WorkKind, 'granary'>, { readonly k: number; readonly mid: number }>> = {
  gatehouse: { k: 0.58, mid: -2 },
  onager: { k: 0.52, mid: -3 },
  trench: { k: 0.58, mid: -1.25 },
  spire: { k: 0.52, mid: -2.8 },
  obelisk: { k: 0.52, mid: -2.8 },
};
/** The middle of the head of a cell, clear of a deposit's top corner and of the bees under it. */
const HEAD_Y = -3.1;
/** The shapes' own top and foot, which the filling rises between. */
const [TOP, FOOT] = [-8.8, 7.6];

/** A Granary on the map: a store built along the inside of its cell's sides, through the corners a deposit fills. */
const STORE = `M${[5, 0, 1, 2, 3, 4].map((i) => corner(i, 0.83)).map(({ x, y }) => `${f2(x)} ${f2(y)}`).join('L')}Z`;

/** A Work on its cell, `built` of it (0–1) done: whole at 1. A Granary runs round the rim, the rest stand at the head. `id` names its filling, one a cell. */
export function WorkGround({ kind, built, id }: { kind: WorkKind; built: number; id: string }) {
  const stands = built >= 1;
  const cls = stands ? 'work' : 'work under-way';
  if (kind === 'granary')
    return (
      <g class={cls} data-work={kind} data-built={built.toFixed(2)}>
        {!stands && <path class="store plan" d={STORE} />}
        {built > 0 && ['store case', 'store'].map((c) => <path key={c} class={c} d={STORE} pathLength={1} stroke-dasharray={stands ? undefined : `${built.toFixed(3)} 1`} />)}
      </g>
    );
  const { k, mid } = AT_HEAD[kind];
  const d = SHAPES[kind];
  const top = FOOT - (FOOT - TOP) * built;
  return (
    <g class={cls} data-work={kind} data-built={built.toFixed(2)} transform={`translate(0 ${f2(HEAD_Y - mid * k)}) scale(${k})`}>
      {!stands && (
        <clipPath id={id}>
          <rect x={-10} y={f2(top)} width={20} height={f2(FOOT - top)} />
        </clipPath>
      )}
      {built > 0 && <path class="laid" d={d} clip-path={stands ? undefined : `url(#${id})`} />}
      {!stands && <path class="shape" d={d} />}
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
