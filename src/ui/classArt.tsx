/**
 * Her classes of ground as the map draws them (spec 09, The two arms;
 * DESIGN.md, the map): a grain in her ground itself, under every mark, so a
 * class is read as a region and never as one more mark on a cell. Stone,
 * which turns strike, is laid in courses of brick; Veiled, which turns
 * magic, is a veil of dots. A class that turns nearly all of one and some of
 * the other (Bulwark, Shrouded) draws the first heavy, with a band of the
 * other at the cell's foot; Guarded, half and half, is brick above and dots
 * below; Plain is bare. The grain runs on from cell to cell. Lines against
 * dots, so none is told by hue, and heavier for more.
 */
import type { CellClass } from '../engine/engine';
import { R } from './geometry';
import { f2 } from './mapArt';

/** Half a cell's width at its middle, and its half width at the height `y`. */
const SIDE = (R * Math.sqrt(3)) / 2;
const halfAt = (y: number): number => Math.max(0, Math.min(SIDE, (R - Math.abs(y)) * Math.sqrt(3)));

/** A course's height: four to a row of cells, so the courses of one row meet the next's. */
const COURSE = 3.75;
/** Rows of dots, six to a row of cells, and how far apart the dots of a row stand. */
const ROW = 2.5;
const DOT = (2 * SIDE) / 6;

/** Courses of brick between the heights `from` and `to`, as one path. */
function bricks(from: number, to: number): string {
  const out: string[] = [];
  for (let i = -2; i <= 2; i++) {
    const y = i * COURSE;
    if (y >= from && y <= to) out.push(`M${f2(-halfAt(y))} ${f2(y)}H${f2(halfAt(y))}`);
  }
  for (let i = -3; i <= 2; i++) {
    // Each course's joints stand over the middles of the bricks under them.
    for (const x of i % 2 === 0 ? [0] : [-SIDE / 2, SIDE / 2]) {
      const end = R - Math.abs(x) / Math.sqrt(3);
      const [a, b] = [Math.max(from, -end, i * COURSE), Math.min(to, end, (i + 1) * COURSE)];
      if (b > a) out.push(`M${f2(x)} ${f2(a)}V${f2(b)}`);
    }
  }
  return out.join('');
}

/** Rows of dots between the heights `from` and `to`, as one path of strokes with no length: its caps draw them. */
function dots(from: number, to: number): string {
  const out: string[] = [];
  for (let i = -3; i <= 3; i++) {
    const y = i * ROW;
    if (y < from || y > to) continue;
    for (let j = -3; j <= 3; j++) {
      const x = (j + (i % 2 === 0 ? 0 : 0.5)) * DOT;
      if (Math.abs(x) < halfAt(y) - 0.5) out.push(`M${f2(x)} ${f2(y)}h0`);
    }
  }
  return out.join('');
}

/** A class's two grains: the brick and the dots, each a path, and which of them is heavy. */
interface Grain {
  readonly brick?: string;
  readonly veil?: string;
  readonly heavy?: 'brick' | 'veil';
}

const GRAINS: Readonly<Record<CellClass, Grain>> = {
  plain: {},
  stone: { brick: bricks(-R, R) },
  veiled: { veil: dots(-R, R) },
  bulwark: { brick: bricks(-R, COURSE), veil: dots(2 * ROW, R), heavy: 'brick' },
  shrouded: { brick: bricks(COURSE, R), veil: dots(-R, ROW), heavy: 'veil' },
  guarded: { brick: bricks(-R, 0), veil: dots(ROW, R) },
};

/** How far from a cell's middle the grain is left out under a mark that stands there, and under her heart's sigil and alarm. */
const CLEAR = { mark: 4.1, heart: 6.1 } as const;

/**
 * `ground`'s grain on one cell, round its centre. Under a mark in the
 * cell's middle (`under`) her ground, `fill`, is left bare, so a demon's
 * mark or her sigil is read on it as on Plain ground.
 */
export function ClassGrain({ ground, under = null, fill }: { ground: CellClass; under?: keyof typeof CLEAR | null; fill?: string }) {
  const { brick, veil, heavy } = GRAINS[ground];
  if (!brick && !veil) return null;
  return (
    <g class="grain" data-grain={ground}>
      {brick && <path class={heavy === 'brick' ? 'brick heavy' : 'brick'} d={brick} />}
      {veil && <path class={heavy === 'veil' ? 'veil heavy' : 'veil'} d={veil} />}
      {under !== null && <circle cy={-0.9} r={CLEAR[under]} style={{ fill }} />}
    </g>
  );
}
