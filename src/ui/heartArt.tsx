/**
 * The shell's heart as the map draws it (DESIGN.md, the map; #545): a
 * negative of its ground, black with its sigil lit, and a winding on the bare sheet
 * that turns into it. Unrest is read from it: each step turns one more ring of
 * the shell's ground, along the ground from the heart, to a dark negative of
 * itself, and the winding reaches as far behind it, so the ground wakes from the
 * heart out to meet the hive. No cell has the winding on it (#561). It turns only while the hive plays, and
 * quicker the higher the unrest; a shell that sends no surges has no unrest,
 * and only its heart is wound. Once the heart is taken there is none of it.
 */
import { useRef } from 'preact/hooks';
import { f2, hex } from './mapArt';
import { centreOf, R } from './geometry';

/** From one cell's middle to the next's. */
const STEP = R * Math.sqrt(3);
/** How far the winding shows round the heart with nothing woken. */
export const WOUND = STEP * 1.6;
/** Its arms, and how fast each opens: how far out it goes for each step round, as a share of how far out it is. */
const ARMS = 9;
const OPENS = 0.42;
/** Seconds the winding takes to turn once, at no unrest and at the most. */
const SLOW = 70;
const QUICK = 24;

/** The heart's hexagon, a step larger than a cell. */
export const VOID = hex(1.1);

/** How much of the way out from the heart's own winding each arm in three goes, so its end is ragged, never a ring. */
const REACHES = [1, 0.62, 0.82];

/** The winding's arms, reaching `far` at the most, as one path. Each opens at one angle all the way out, so the arms lie close at the heart and wide apart far from it, and the turning reads as everything drawn in. */
export function winding(far: number): string {
  const out: string[] = [];
  for (let i = 0; i < ARMS; i++) {
    const points: string[] = [];
    const end = WOUND + (far - WOUND) * REACHES[i % REACHES.length]!;
    for (let r = R * 1.05; r <= end; r *= 1.045) {
      const a = (i / ARMS) * 2 * Math.PI + Math.log(r) / OPENS;
      points.push(`${f2(r * Math.cos(a))} ${f2(r * Math.sin(a))}`);
    }
    out.push(`M${points.join('L')}`);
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

/** The winding round `heart` at `at`, reaching past the farthest of `woken`; `unrest` is a share of the most it reaches. */
export function useWinding(heart: string, woken: readonly string[], unrest: number, at: number, turns: boolean): Wound {
  const turned = useRef<Turned | null>(null);
  const seconds = turned.current === null ? 0 : (at - turned.current.at) / 1000;
  turned.current = turnedTo(turned.current, at, unrest, turns);
  const c = centreOf(heart);
  const far = Math.max(WOUND, ...woken.map((key) => Math.hypot(centreOf(key).x - c.x, centreOf(key).y - c.y) + R * 1.6));
  const drawn = useRef<{ heart: string; far: number; arms: string } | null>(null);
  const was = drawn.current?.heart === heart ? drawn.current.far : null;
  const reach = reachedTo(was, far, seconds, turns);
  if (was !== reach) drawn.current = { heart, far: reach, arms: winding(reach) };
  return { turn: `translate(${f2(c.x)} ${f2(c.y)}) rotate(${f2(turned.current.by)})`, arms: drawn.current!.arms };
}

/** The winding: on the bare sheet, under every cell, so it shows only in the space round and between the ground. */
export const WoundSheet = ({ turn, arms }: Wound) => <path class="winding" d={arms} transform={turn} aria-hidden="true" />;
