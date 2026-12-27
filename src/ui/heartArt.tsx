/**
 * The shell's heart as the map draws it (DESIGN.md, the map; #545): a
 * negative of its ground, black with its sigil lit, and a winding that turns
 * into it. Unrest is read from it: each step turns one more ring of the
 * shell's ground, along the ground from the heart, to a dark negative of
 * itself with the winding running over it, so the ground wakes from the heart
 * out to meet the hive. The winding turns only while the hive plays, and
 * quicker the higher the unrest; a shell that sends no surges has no unrest,
 * and only its heart is wound. Once the heart is taken there is none of it.
 */
import { useRef } from 'preact/hooks';
import { f2, hex } from './mapArt';
import { centreOf, R } from './geometry';

/** From one cell's middle to the next's. */
const STEP = R * Math.sqrt(3);
/** How far the winding shows on the bare sheet round the heart. */
export const WOUND = STEP * 1.6;
/** Its arms, and how far apart, in cells, one turn of an arm brings it back. */
const ARMS = 9;
const TURN = STEP * 2.6;
/** Seconds the winding takes to turn once, at no unrest and at the most. */
const SLOW = 70;
const QUICK = 24;

/** The heart's hexagon, a step larger than a cell. */
export const VOID = hex(1.1);
const SEAM = hex(0.985);

/** The winding's arms out to `far`, as one path: each turns evenly with its distance, so the turning reads as ground drawn in. */
export function winding(far: number): string {
  const out: string[] = [];
  for (let i = 0; i < ARMS; i++) {
    const points: string[] = [];
    // The points stand closer the farther out, where the same angle is a longer line, so an arm is round all along.
    for (let r = R * 1.05; r <= far; r += 4.5 / Math.sqrt(r)) {
      const a = (i / ARMS + r / TURN) * 2 * Math.PI;
      points.push(`${f2(r * Math.cos(a))} ${f2(r * Math.sin(a))}`);
    }
    out.push(`M${points.join('L')}`);
  }
  return out.join('');
}

/** How far the winding has turned, in degrees, `at` (ms): it goes on from `was` while it `turns`, and holds where it is otherwise. */
export interface Turned {
  readonly at: number;
  readonly by: number;
}
export function turnedTo(was: Turned | null, at: number, unrest: number, turns: boolean): Turned {
  if (was === null || !turns) return { at, by: was?.by ?? 0 };
  // Never more than a second at once, so a tab left and come back to doesn't leap.
  const seconds = Math.max(0, Math.min(1, (at - was.at) / 1000));
  return { at, by: (was.by + (seconds * 360) / (SLOW - (SLOW - QUICK) * unrest)) % 360 };
}

/** The winding now: the turn it is drawn at, and its arms out to the farthest woken cell. */
export interface Wound {
  readonly turn: string;
  readonly arms: string;
}

/** The arms on the bare sheet round the heart: the same arms, cut short. */
const NEAR = winding(WOUND);

/** The winding round `heart` at `at`, its arms reaching the farthest of `woken`; `unrest` is a share of the most it reaches. */
export function useWinding(heart: string, woken: readonly string[], unrest: number, at: number, turns: boolean): Wound {
  const turned = useRef<Turned | null>(null);
  turned.current = turnedTo(turned.current, at, unrest, turns);
  const c = centreOf(heart);
  const far = Math.max(0, ...woken.map((key) => Math.hypot(centreOf(key).x - c.x, centreOf(key).y - c.y) + R));
  const drawn = useRef<{ far: number; arms: string } | null>(null);
  if (drawn.current?.far !== far) drawn.current = { far, arms: winding(far) };
  return { turn: `translate(${f2(c.x)} ${f2(c.y)}) rotate(${f2(turned.current.by)})`, arms: drawn.current.arms };
}

/** The winding on the bare sheet round the heart: drawn under every cell. */
export const WoundSheet = ({ turn }: Wound) => <path class="winding on-sheet" d={NEAR} transform={turn} aria-hidden="true" />;

/** The winding over the woken ground: drawn over the shell's fills, under its classes' grain and everything on its cells. */
export const WoundGround = ({ turn, arms, woken }: Wound & { woken: readonly string[] }) => (
  <>
    <clipPath id="woken">
      {woken.map((key) => (
        <polygon key={key} points={SEAM} transform={`translate(${f2(centreOf(key).x)} ${f2(centreOf(key).y)})`} />
      ))}
    </clipPath>
    <g clip-path="url(#woken)" aria-hidden="true">
      <path class="winding" d={arms} transform={turn} />
    </g>
  </>
);
