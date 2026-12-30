/** The plates that go with the Heroes' meetings, but the Warrior's, which are the Gate's (`plates.ts`); and Hekate's name. Two for each Hero: where it is found, and what is remembered. */
import { body, crowned, profile } from './figures';
import { architect, matriarch } from './heroes';
import { BLACK, block, curve, cut, fill, hexagon, HONEY, mix, numbers, path, placed, plate, rays, ribbon, rimmed, stroke, wedge, within, type Point } from './line';
import { sigil, stillSigil } from './seal';

/** She says who she is: her sigil. */
export const herSigil = (): string => plate(cut(rays([240, 300], 96, [214, 220], [470, 300], [3.2, 2])) + placed(block(path(hexagon([0, 0], 104)), 12), [240, 300], 0, 1.96) + placed(sigil(), [240, 300], 0, 1.96));

/** The snake come in at the foot of a plate, at the left, with Hekate on it. */
const carried = (): string => body(curve([[196, 624], [150, 588], [112, 606], [78, 588], [70, 556]]), 16, 12, 14, 7) + crowned([72, 538], 22, 0.29, 'small');

/** Comb across a part of a plate: whole where `whole` says so, else gone. */
function comb(r: number, whole: (at: Point) => number): string {
  let d = '';
  const across = r * Math.sqrt(3);
  for (let j = 0; j * r * 1.5 < 640; j++)
    for (let i = -1; i * across < 520; i++) {
      const at: Point = [(i + (j % 2) / 2) * across, j * r * 1.5];
      const width = whole(at);
      if (width > 0) d += stroke(path(hexagon(at, r - 3)), Math.round(width * 10) / 10);
    }
  return d;
}

/** Galleria: comb gone to silk, and the Architect over the one cell left. */
export function atWork(): string {
  const rnd = numbers(59);
  const cell: Point = [240, 462];
  let silk = '';
  for (let i = 0; i < 30; i++) {
    const [a, b]: [Point, Point] = [[rnd(-20, 500), rnd(-10, 90)], [rnd(-20, 500), rnd(60, 330)]];
    silk += wedge([a, [(a[0] + b[0]) / 2 + rnd(-16, 16), (a[1] + b[1]) / 2 + rnd(20, 60)], b], 1.5);
  }
  return plate(
    comb(21, ([x, y]) => (Math.hypot(x - 240, y - 240) < 150 || rnd(0, 1) < 0.3 ? 0 : mix(2.4, 0.5, within(y / 420)))) +
      cut(silk) +
      block('M240 60C350 60 404 190 420 330C426 420 380 480 240 480C100 480 54 420 60 330C76 190 130 60 240 60Z') +
      cut(rays(cell, 64, [96, 104], [330, 230], [4.6, 2.8])) +
      block('M240 60C330 60 372 180 384 300C390 400 330 430 240 430C150 430 90 400 96 300C108 180 150 60 240 60Z') +
      architect(cell) +
      carried(),
  );
}

/** What it built: Hekate's temple, high in the Oak while it lived, and one small sleeper who could see it from the roots. */
export function theTemple(): string {
  const rnd = numbers(83);
  const middle: Point = [240, 216];
  const wall = (y: number, s: -1 | 1) => 240 + s * (196 - 30 * Math.sin(y / 130) + within((y - 430) / 170) ** 2 * 60);
  let bark = '';
  for (const s of [-1, 1] as const)
    for (let i = 0; i < 6; i++)
      for (let y = rnd(-50, 0); y < 560; ) {
        const to = y + rnd(60, 170);
        const line: Point[] = [];
        for (let q = y; q <= to; q += 18) line.push([wall(q, s) + s * (10 + i * 13 + 2 * Math.sin(q / 18 + i)), q]);
        bark += wedge(line, rnd(2, 4.4));
        y = to + rnd(6, 20);
      }
  // Pillars of stacked cells either side, and steps under the great window.
  const pillar = (x: number) => Array.from({ length: 9 }, (_, i) => path(hexagon([x, 176 + i * 25], 14.4))).join('');
  const steps = [0, 1, 2, 3].map((i) => `M${134 - i * 13} ${398 + i * 13}H${346 + i * 13}V${407 + i * 13}H${134 - i * 13}Z`).join('');
  const roots = [[[-10, 540], [90, 520], [170, 556], [250, 610]], [[490, 536], [400, 518], [330, 552], [262, 612]], [[60, 610], [130, 566], [200, 584], [230, 610]], [[430, 612], [360, 570], [300, 584], [270, 610]]] as const;
  // Coiled among the roots, its head up to look.
  const coil: Point[] = Array.from({ length: 60 }, (_, i) => {
    const t = i / 59;
    const a = 0.4 + t * Math.PI * 4.6;
    return [240 + mix(56, 18, t) * Math.cos(a), 574 - t * 22 + mix(17, 6, t) * Math.sin(a)];
  });
  return plate(
    cut(rays(middle, 88, [150, 158], [420, 300], [4.8, 3])) +
      `<path d="${path([...Array.from({ length: 40 }, (_, i): Point => [wall(i * 16, -1), i * 16]), [-10, 640], [-10, -10]])}${path([...Array.from({ length: 40 }, (_, i): Point => [wall(i * 16, 1), i * 16]), [490, 640], [490, -10]])}" fill="${BLACK}"/>` +
      cut(bark) +
      block(path([[240, 44], [388, 130], [388, 404], [92, 404], [92, 130]]), 10) +
      stroke(path([[240, 48], [384, 132], [384, 392], [96, 392], [96, 132]]), 4) +
      stroke(path([[240, 64], [370, 140]], true) + path([[240, 64], [110, 140]], true), 2) +
      placed(stillSigil(), middle, 0, 1.02) +
      cut(pillar(120) + pillar(360)) +
      rimmed(path([[214, 392], [214, 348], [240, 332], [266, 348], [266, 392]]), 3) +
      fill(path([[222, 392], [222, 353], [240, 342], [258, 353], [258, 392]]), HONEY) +
      block(steps, 6) +
      cut(steps) +
      roots.map((line) => rimmed(ribbon(curve(line, 10), (t) => mix(17, 9, t)).outline, 3)).join('') +
      body([...coil, ...curve([coil.at(-1)!, [232, 538], [240, 522]], 8).slice(1)], 9, 7, 9, 5, [0]) +
      placed(profile(), [240, 520], -58, 0.62),
  );
}

/** Braula: the Matriarch over cells with nobody in them. */
export function lullaby(): string {
  let cells = '';
  const r = 33;
  for (let j = 0; j < 4; j++)
    for (let i = -5; i <= 5; i++) {
      const at: Point = [240 + (i + (j % 2) / 2) * r * Math.sqrt(3), 470 + j * r * 1.5 + 0.00055 * ((i + (j % 2) / 2) * r * Math.sqrt(3)) ** 2];
      cells += block(path(hexagon(at, r)), 2) + cut(path(hexagon(at, r - 2.4))) + fill(path(hexagon([at[0], at[1] + 1.6], r - 8)), BLACK) + stroke(path(hexagon([at[0], at[1] + 5], r - 16).slice(0, 4), true), 1.6);
    }
  return plate(cut(rays([240, 230], 60, [190, 200], [420, 320], [3.4, 2])) + block('M240 96C340 96 470 260 480 480H0C10 260 140 96 240 96Z') + matriarch() + cells + carried());
}

/** The winter it brought them through: every bee of the hive in one ball, its head to the warm middle, and snow. */
export function theWinter(): string {
  const rnd = numbers(12);
  const middle: Point = [240, 306];
  let bees = '';
  for (let k = 9; k >= 1; k--) {
    const count = Math.round(k * 5.6);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + k * 0.7;
      const far = 20 + k * 16.5;
      const at: Point = [middle[0] + far * Math.cos(a), middle[1] + far * Math.sin(a)];
      const drawn =
        block('M-15 0C-15 -8 -4 -9 2 -7C8 -7 13 -4 13 0C13 4 8 7 2 7C-4 9 -15 8 -15 0Z', 5) +
        cut('M-15 0C-15 -7 -7 -7.6 -3.4 -6V6C-7 7.6 -15 7 -15 0ZM-1 -6.6H5V6.6H-1ZM7 -5C11 -5 13 -3 13 0C13 3 11 5 7 5Z') +
        stroke('M-11 -7V7M-7 -7V7', 1.8, BLACK) +
        (k > 7 ? stroke('M1 -7L-12 -14M1 7L-12 14', 2.6) : '');
      bees += placed(drawn, at, (a * 180) / Math.PI + 180 + rnd(-9, 9), mix(0.86, 1.06, k / 9));
    }
  }
  const flakes = Array.from({ length: 74 }, () => {
    const at: Point = [rnd(6, 474), rnd(6, 594)];
    const s = rnd(3, 9);
    return Math.hypot(at[0] - middle[0], at[1] - middle[1]) < 208
      ? ''
      : [0, 1, 2].map((i) => path([[at[0] - s * Math.cos((i * Math.PI) / 3 + s), at[1] - s * Math.sin((i * Math.PI) / 3 + s)], [at[0] + s * Math.cos((i * Math.PI) / 3 + s), at[1] + s * Math.sin((i * Math.PI) / 3 + s)]], true)).join('');
  }).join('');
  return plate(stroke(flakes, 2) + bees + fill(path(hexagon(middle, 19)), HONEY) + cut(rays(middle, 12, [23, 23], [31, 28], [2.4, 1.6])));
}
