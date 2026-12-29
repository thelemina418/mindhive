/**
 * The shell's classes of ground as the map draws them (spec 09, The two arms;
 * DESIGN.md, the map; #516): a grain in the shell's ground itself, under every mark,
 * so a class is read as a region and never as one more mark on a cell. The
 * grain says who to send. Stone, which turns magic, is a wall in courses of
 * brick, for soldiers to break; Veiled, which turns strike, is a mist of
 * dots, for melissae to lift. Ground that turns both is scaled: Guarded, half
 * and half, bare scales; Bulwark, nearly all of magic, scales with a ridge,
 * for soldiers; Shrouded, nearly all of strike, scales with an eye, for
 * melissae. Plain is bare. The grain runs on from cell to cell. Lines
 * against dots, so none is told by hue.
 */
import type { CellClass } from '../engine/engine';
import { R } from './geometry';
import { f2 } from './mapArt';
import type { CellReading } from './mapReading';

/** Half a cell's width at its middle, and its half width at the height `y`. */
const SIDE = (R * Math.sqrt(3)) / 2;
const halfAt = (y: number, k = 1): number => Math.max(0, Math.min(SIDE * k, (R * k - Math.abs(y)) * Math.sqrt(3)));
/** How far out the lines run: to the seam and not over it, so no grain shows in the gap between two cells or past the last of them (#553). */
const RIM = 0.935;

/** A course's height, of bricks or of scales: four to a row of cells, so the courses of one row meet the next's. */
const COURSE = 3.75;
/** Rows of dots, six to a row of cells, and how far apart the dots of a row stand. */
const ROW = 2.5;
const DOT = (2 * SIDE) / 6;
/** A scale's width: four across a cell. */
const SCALE = SIDE / 2;
/** The straight parts a scale's curve is drawn in, so one at the cell's edge ends there. */
const PARTS = 12;

/** Courses of brick, as one path. */
function bricks(): string {
  const out: string[] = [];
  for (let i = -2; i <= 2; i++) out.push(`M${f2(-halfAt(i * COURSE, RIM))} ${f2(i * COURSE)}H${f2(halfAt(i * COURSE, RIM))}`);
  for (let i = -3; i <= 2; i++) {
    // Each course's joints stand over the middles of the bricks under them.
    for (const x of i % 2 === 0 ? [0] : [-SIDE / 2, SIDE / 2]) {
      const end = R * RIM - Math.abs(x) / Math.sqrt(3);
      const [a, b] = [Math.max(-end, i * COURSE), Math.min(end, (i + 1) * COURSE)];
      if (b > a) out.push(`M${f2(x)} ${f2(a)}V${f2(b)}`);
    }
  }
  return out.join('');
}

/** Rows of dots, as one path of strokes with no length: its caps draw them. */
function dots(): string {
  const out: string[] = [];
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      const x = (j + (i % 2 === 0 ? 0 : 0.5)) * DOT;
      if (Math.abs(x) < halfAt(i * ROW) - 0.5) out.push(`M${f2(x)} ${f2(i * ROW)}h0`);
    }
  }
  return out.join('');
}

/** Where each scale's head stands, course by course, each over the join of the two under it. */
const HEADS: readonly (readonly [number, number])[] = Array.from({ length: 7 }, (_, i) => i - 4).flatMap((i) => Array.from({ length: 6 }, (_, j) => [(j - 3 + (i % 2 === 0 ? 0.5 : 0)) * SCALE, i * COURSE] as const));

/** Whether a point lies in the cell, short of its seam. */
const inside = (x: number, y: number): boolean => Math.abs(x) <= halfAt(y, RIM);

/** A scale's lower edge at `t`, from its left shoulder (0) round its point (1/2) to its right (1). */
const rim = ([x, y]: readonly [number, number], t: number) => ({ x: x + (t - 0.5) * SCALE, y: y + COURSE * 0.45 + COURSE * 0.8 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) });

/** Courses of scales, as one path: the parts of each scale's edge that lie in the cell. */
function scales(): string {
  const out: string[] = [];
  for (const head of HEADS) {
    let drawing = false;
    for (let i = 0; i <= PARTS; i++) {
      const { x, y } = rim(head, i / PARTS);
      const here = inside(x, y);
      if (here) out.push(`${drawing ? 'L' : 'M'}${f2(x)} ${f2(y)}`);
      drawing = here;
    }
  }
  return out.join('');
}

/** What each scale carries in its middle: a ridge down it, or an eye. */
const ridges = (): string => HEADS.filter(([x, y]) => inside(x, y + COURSE * 0.55) && inside(x, y + COURSE * 1.15)).map(([x, y]) => `M${f2(x)} ${f2(y + COURSE * 0.55)}V${f2(y + COURSE * 1.15)}`).join('');
const eyes = (): string => HEADS.filter(([x, y]) => inside(Math.abs(x) + 0.4, y + COURSE * 0.8)).map(([x, y]) => `M${f2(x)} ${f2(y + COURSE * 0.8)}h0`).join('');

/** A class's grain: what is ruled in line, what is dotted, and whether the line is a scale's. */
interface Grain {
  readonly line?: string;
  readonly ridge?: string;
  readonly dots?: string;
}

const SCALES = scales();
const GRAINS: Readonly<Record<CellClass, Grain>> = {
  plain: {},
  stone: { line: bricks() },
  veiled: { dots: dots() },
  bulwark: { line: SCALES, ridge: ridges() },
  shrouded: { line: SCALES, dots: eyes() },
  guarded: { line: SCALES },
};

/** How far from a cell's middle the grain is left out under what stands there: a demon's sigil, a reliquary's casket, a flower, the shell's heart's sigil, and the pennant. The strike clears none of it (#552): the time left is cased instead. */
const CLEAR = { demon: 6.2, reliquary: 4.5, pollen: 4.6, heart: 6.9, pennant: 4.4 } as const;

/** What of a cell's own the grain leaves its middle to, if anything. */
export const clearOf = (c: CellReading, heart: boolean): keyof typeof CLEAR | null =>
  heart ? 'heart' : c.demon !== null ? 'demon' : c.reliquary !== null ? 'reliquary' : c.pollen !== null ? 'pollen' : c.pennant ? 'pennant' : null;

/**
 * `ground`'s grain on one cell, round its centre. Under a mark in the
 * cell's middle (`under`) the shell's ground, `fill`, is left bare, so a demon's
 * sigil or the shell's own is read on it as on Plain ground.
 */
export function ClassGrain({ ground, under = null, fill }: { ground: CellClass; under?: keyof typeof CLEAR | null; fill?: string }) {
  const { line, ridge, dots: dotted } = GRAINS[ground];
  if (!line && !dotted) return null;
  return (
    <g class="grain" data-grain={ground}>
      {line && <path class={ground === 'stone' ? 'brick' : 'scale'} d={line} />}
      {ridge && <path class="ridge" d={ridge} />}
      {dotted && <path class={ground === 'veiled' ? 'veil' : 'eye'} d={dotted} />}
      {under !== null && <circle r={CLEAR[under]} style={{ fill }} />}
    </g>
  );
}
