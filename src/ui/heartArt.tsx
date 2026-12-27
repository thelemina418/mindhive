/**
 * The shell's heart as the map draws it (DESIGN.md, the map; #545): a
 * negative of its ground, black with its sigil lit, and a whirl that turns into
 * it. Unrest is read from the ground: each step turns one more ring of the
 * shell's, along the ground from the heart, to a dark negative of itself. The
 * whirl is the heart's own and keeps to it (#564): on the bare sheet, seen
 * between the cells, a few cells out at the most, and over the cells beside the
 * heart alone. It turns only while the hive plays, and reaches a little farther
 * and turns a little quicker the higher the unrest. Once the heart is taken
 * there is none of it.
 */
import { useRef } from 'preact/hooks';
import { CELL, f2, hex } from './mapArt';
import { centreOf, R } from './geometry';

/** From one cell's middle to the next's. */
const STEP = R * Math.sqrt(3);
/** How far the whirl reaches round the heart at no unrest, and how much farther at the most. */
export const WOUND = STEP * 1.6;
const GROWS = STEP * 3;
/** How far it lies over the ground itself: the cells beside the heart, and no more at any unrest. */
const OVER = STEP * 1.9;
/** Its arms, and how fast each opens: how far out it goes for each step round, as a share of how far out it is. */
const ARMS = 9;
const OPENS = 0.42;
/** How wide an arm is at the heart; from there it thins to a point. */
const WIDE = 1;
/** Seconds the whirl takes to turn once, at no unrest and at the most. */
const SLOW = 90;
const QUICK = 48;

/** The heart's hexagon, a step larger than a cell. */
export const VOID = hex(1.1);

/** How far of its reach each arm in three goes, so the whirl's edge is ragged, never a ring. */
const REACHES = [1, 0.72, 0.86];

/**
 * The whirl's arms, reaching `far` at the most, as one filled path. Each opens
 * at one angle all the way out, close to the next at the heart and wide apart
 * far from it, and thins from the heart to a point, so it is fainter the
 * farther out it is and ends in nothing.
 */
export function winding(far: number): string {
  const out: string[] = [];
  // From under the heart's edge, so none starts loose beside it.
  const from = R * 0.9;
  for (let i = 0; i < ARMS; i++) {
    const one: string[] = [];
    const other: string[] = [];
    const end = from + (far - from) * REACHES[i % REACHES.length]!;
    const steps = Math.ceil(Math.log(end / from) / 0.035);
    for (let n = 0; n <= steps; n++) {
      const r = from * (end / from) ** (n / steps);
      const half = (WIDE / 2) * (1 - (r - from) / (end - from));
      const a = (i / ARMS) * 2 * Math.PI + Math.log(r) / OPENS;
      // Across the arm: a quarter turn from the way it runs.
      const across = a + Math.atan(1 / OPENS) + Math.PI / 2;
      const [x, y, dx, dy] = [r * Math.cos(a), r * Math.sin(a), half * Math.cos(across), half * Math.sin(across)];
      one.push(`${f2(x + dx)} ${f2(y + dy)}`);
      other.unshift(`${f2(x - dx)} ${f2(y - dy)}`);
    }
    out.push(`M${one.join('L')}L${other.join('L')}Z`);
  }
  return out.join('');
}

/** How far out the winding is drawn, on from `was` toward `far`: at an even speed while it `turns`, so a step of unrest is seen to spread, and there at once otherwise. */
const SPREAD = STEP * 1.6;
export const reachedTo = (was: number | null, far: number, seconds: number, turns: boolean): number =>
  was === null || !turns ? far : was < far ? Math.min(far, was + Math.max(0, seconds) * SPREAD) : Math.max(far, was - Math.max(0, seconds) * SPREAD);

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

/** The winding now: the turn it is drawn at, and its arms, out past the farthest woken cell. */
export interface Wound {
  readonly turn: string;
  readonly arms: string;
}

/** The whirl round `heart` at `at`, reaching farther with `unrest`, a share of the most it reaches. */
export function useWinding(heart: string, unrest: number, at: number, turns: boolean): Wound {
  const turned = useRef<Turned | null>(null);
  const seconds = turned.current === null ? 0 : (at - turned.current.at) / 1000;
  turned.current = turnedTo(turned.current, at, unrest, turns);
  const c = centreOf(heart);
  const far = WOUND + GROWS * unrest;
  const drawn = useRef<{ heart: string; far: number; arms: string } | null>(null);
  const was = drawn.current?.heart === heart ? drawn.current.far : null;
  const reach = reachedTo(was, far, seconds, turns);
  if (was !== reach) drawn.current = { heart, far: reach, arms: winding(reach) };
  return { turn: `translate(${f2(c.x)} ${f2(c.y)}) rotate(${f2(turned.current.by)})`, arms: drawn.current!.arms };
}

/** The whirl on the bare sheet, under every cell: it shows round the ground and in the gaps between its cells. */
export const WoundSheet = ({ turn, arms }: Wound) => <path class="winding" d={arms} transform={turn} aria-hidden="true" />;

const NEAR = winding(OVER);

/** The whirl over the ground beside the heart, `beside`, thinned to nothing before the cells past it. */
export const WoundGround = ({ turn, beside }: Wound & { beside: readonly string[] }) => (
  <>
    <clipPath id="beside-heart">
      {beside.map((key) => (
        <polygon key={key} points={CELL} transform={`translate(${f2(centreOf(key).x)} ${f2(centreOf(key).y)})`} />
      ))}
    </clipPath>
    <g clip-path="url(#beside-heart)" aria-hidden="true">
      <path class="winding on-ground" d={NEAR} transform={turn} />
    </g>
  </>
);
