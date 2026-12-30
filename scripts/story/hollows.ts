/** The hollows past the Gate (#347): each one scene, before it is freed and after. */
import { coiled, face, hekate, shed, snake, wings } from './figures';
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, rays, ribbon, rimmed, stroke, wedge, within, type Point } from './line';

const both = (d: string): string => `<g>${d}</g><g transform="scale(-1 1)">${d}</g>`;

/** Galleria's young, face on at the origin, its head 200 across: a hard round head, six small eyes a side, and jaws. */
function young(eating = false): string {
  const HEAD = 'M0 -92C58 -92 100 -56 100 -4C100 44 62 74 0 76C-62 74 -100 44 -100 -4C-100 -56 -58 -92 0 -92Z';
  const eyes = ([[78, -14], [84, 2], [80, 18], [68, 30], [54, 34], [62, 8]] as const).map(([x, y]) => path(hexagon([x, y], 5.6))).join('');
  // Curved in from either side to bite, toothed along the inner edge.
  const jaw = 'M40 48C74 44 100 66 98 98C96 128 70 150 36 154L44 141L28 142L40 127L27 124L43 112L32 105L50 98C52 88 44 78 26 74Z';
  // What it is at, behind its jaws.
  const bite = [[50, PAPER], [44, BLACK], [37, HONEY]] as const;
  return (
    (eating ? block(path(hexagon([0, 108], 50)), 12) + bite.map(([r, colour]) => fill(path(hexagon([0, 108], r)), colour)).join('') : '') +
    block(HEAD, 14) +
    cut(HEAD) +
    // The seam down its brow, and the plate it parts round.
    stroke('M0 -92V-34M0 -34L-34 44M0 -34L34 44M-34 44Q0 54 34 44', 4, BLACK) +
    both(fill(eyes, BLACK) + fill(wedge([[22, -84], [50, -62], [66, -34]], 3.4) + wedge([[14, -70], [34, -48], [46, -20]], 2.8) + wedge([[92, 20], [82, 42], [60, 58]], 3.2), BLACK) + block(jaw, 9) + cut(jaw) + fill(wedge([[62, 62], [82, 78], [82, 106]], 3), BLACK) + stroke('M72 40C88 40 96 48 102 60', 11, BLACK) + stroke('M72 40C88 40 96 48 102 60', 5)) +
    block('M-26 50Q0 40 26 50L22 70Q0 78 -22 70Z', 7) +
    cut('M-26 50Q0 40 26 50L22 70Q0 78 -22 70Z') +
    fill('M-3 66L0 78L3 66Z', BLACK)
  );
}

/** A moth from above, its wings half open, 40 across. */
const MOTH = 'M0 -9L3 -4L20 -12L17 6L5 4L3 14L0 18L-3 14L-5 4L-17 6L-20 -12L-3 -4Z';

/** The wall of comb Galleria is in: each cell's lines thinner to the hole, and gone where it has eaten. */
function wall(hole: (at: Point) => number): string {
  let d = '';
  const r = 27;
  for (let j = 0; j * r * 1.5 < 640; j++)
    for (let i = -1; i * r * Math.sqrt(3) < 520; i++) {
      const at: Point = [(i + (j % 2) / 2) * r * Math.sqrt(3), j * r * 1.5];
      const whole = hole(at);
      if (whole > 0) d += stroke(path(hexagon(at, r - 3.4)), Math.round(mix(1, 5, within(whole)) * 10) / 10);
    }
  return d;
}

const MIDDLE: Point = [240, 270];
const eaten = ([x, y]: Point): number => (Math.hypot((x - MIDDLE[0]) * 1.12, y - MIDDLE[1]) - 176 - 20 * Math.sin(x / 23 + y / 31)) / 110;

/** Silk across a hole: threads from edge to edge of it. */
function silk(rnd: (a: number, b: number) => number, count: number, from: number, to: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = rnd(0, Math.PI * 2);
    const b = a + rnd(0.5, 1.5);
    const at = (turn: number, r: number): Point => [MIDDLE[0] + r * Math.cos(turn), MIDDLE[1] + r * 1.05 * Math.sin(turn)];
    d += wedge([at(a, rnd(from, to)), at((a + b) / 2, rnd(from * 0.86, from)), at(b, rnd(from, to))], rnd(1, 2));
  }
  return cut(d);
}

/** Galleria, eating: it comes up its tunnel through the comb with a cell of honey in its jaws, and others of it look out all round. */
function galleriaBefore(): string {
  const rnd = numbers(19);
  // Its body behind it, ring within ring down the tunnel.
  let rings = '';
  for (let i = 6; i >= 1; i--) {
    const k = i / 6;
    const [x, y, r] = [240 + 74 * k ** 1.5, 262 - 118 * k, mix(128, 62, k)];
    const ring = `M${x - r} ${y}a${r} ${r * 0.92} 0 1 0 ${2 * r} 0a${r} ${r * 0.92} 0 1 0 ${-2 * r} 0Z`;
    rings += block(ring, 12) + cut(ring) + fill(Array.from({ length: 22 }, (_, n) => { const a = Math.PI * (1 + (n + 0.5) / 22); return wedge([[x + r * 0.97 * Math.cos(a), y + r * 0.9 * Math.sin(a)], [x + r * 0.9 * Math.cos(a), y + r * 0.83 * Math.sin(a)], [x + r * 0.8 * Math.cos(a), y + r * 0.74 * Math.sin(a)]], 2.6); }).join(''), BLACK);
  }
  const others = ([[62, 92, 0.2], [418, 82, 0.17], [436, 330, 0.21], [30, 326, 0.17], [398, 520, 0.2], [270, 556, 0.16]] as const).map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s * 148}" fill="${BLACK}"/>` + placed(young(), [x, y], (x - 240) / 14, s)).join('');
  return plate(
    wall(eaten) +
      silk(rnd, 46, 168, 250) +
      rings +
      placed(young(true), [240, 282], 0, 1.14) +
      others +
      snake(curve([[250, 640], [204, 602], [140, 614], [84, 598], [58, 562], [66, 530], [82, 512]]), { widest: 16, neck: 12, step: 14, rim: 7, head: 1.16, turn: -30, she: 0.6, skin: 0.56 }),
  );
}

/** Freed: the shroud it spun cut open from top to foot, the honey there, and Galleria going up out of it, small, a thousand moths. */
function galleriaAfter(): string {
  const rnd = numbers(29);
  const slit = (y: number, s: -1 | 1) => 240 + s * (8 + 104 * Math.sin(Math.PI * within((y - 40) / 500)) ** 0.8);
  let folds = '';
  for (const s of [-1, 1] as const)
    for (let i = 0; i < 9; i++) {
      const line: Point[] = [];
      for (let y = 30; y <= 540; y += 24) line.push([slit(y, s) + s * (6 + i * (4 + 11 * Math.sin(Math.PI * within((y - 20) / 530)))), y + rnd(-2, 2)]);
      folds += wedge(line, mix(5.4, 2, i / 8));
    }
  const heights = Array.from({ length: 60 }, (_, i) => mix(40, 540, i / 59));
  const open = path([...heights.map((y): Point => [slit(y, -1), y]), ...heights.map((y): Point => [slit(y, 1), y]).reverse()]);
  const honey: Point = [240, 372];
  const cells: Point[] = [honey, ...hexagon(honey, 33 * Math.sqrt(3), 0)];
  let moths = '';
  const flown: Point[] = [];
  for (let i = 0; i < 1500; i++) {
    // Out of the slit in a stream that opens as it climbs.
    const y = rnd(4, 288);
    const k = (288 - y) / 284;
    const wide = mix(26, 236, k ** 1.5);
    const at: Point = [240 + 14 * Math.sin(k * 7) + rnd(-wide, wide), y];
    const size = mix(0.9, 0.5, k) * rnd(0.8, 1.15);
    if (flown.some((o) => Math.hypot(o[0] - at[0], o[1] - at[1]) < 24 + 14 * k)) continue;
    flown.push(at);
    moths += placed(block(MOTH, 7) + cut(MOTH) + stroke('M0 -6V14', 2, BLACK), at, (at[0] - 240) / 6 + rnd(-18, 18), size);
  }
  return plate(
    wall(([x, y]) => (Math.abs(x - 240) - (slit(y, 1) - 240) - 118) / 60 + 0.4) +
      block(open, 60) +
      cut(folds) +
      block(open, 6) +
      clipped('slit', open, cut(rays(honey, 54, [104, 110], [330, 220], [4.6, 2.8]))) +
      cells.map((c) => block(path(hexagon(c, 33)), 3) + cut(path(hexagon(c, 30.5))) + fill(path(hexagon(c, 25)), HONEY)).join('') +
      moths +
      shed(curve([[196, 588], [250, 566], [306, 584], [364, 562], [424, 578], [474, 560]]), 14) +
      snake(curve([[262, 640], [210, 598], [146, 612], [84, 594], [54, 552], [70, 504], [66, 462], [86, 432]]), { widest: 18, neck: 14, step: 14, rim: 7, head: 1.4, turn: -18, she: 0.62, skin: 0.64 }),
  );
}

/** One of Braula's legs from the body to its claw, a comb of teeth. */
function clasp(line: readonly Point[], wide: number): string {
  const spine = curve(line, 14);
  const r = ribbon(spine, (t) => mix(wide, wide * 0.5, t) * (1 + 0.16 * Math.sin(t * Math.PI * 6)));
  const [end, before] = [line.at(-1)!, spine.at(-6)!];
  const way = (Math.atan2(end[1] - before[1], end[0] - before[0]) * 180) / Math.PI;
  const teeth = Array.from({ length: 7 }, (_, i) => path([[-2, -21 + i * 6], [22 - Math.abs(i - 3) * 1.6, -18.6 + i * 6], [-2, -16 + i * 6]])).join('');
  const claw = placed(block(`M-8 -22H2V22H-8Z${teeth}`, 8) + cut(`M-8 -22H2V22H-8Z${teeth}`), end, way, wide / 13);
  return rimmed(r.outline, 6) + block(r.outline, 1.5) + claw;
}

/** Braula, face on at the origin and 240 across: all hunched back and bristles, no wings and no waist, its head small and low, near blind, and what it feeds with let down. */
function louse(): string {
  const BACK = 'M0 -128C76 -128 122 -70 120 -8C118 40 74 66 0 66C-74 66 -118 40 -120 -8C-122 -70 -76 -128 0 -128Z';
  const HEAD = 'M0 -18C40 -18 64 4 64 32C64 62 34 82 0 90C-34 82 -64 62 -64 32C-64 4 -40 -18 0 -18Z';
  // Its back in rings, each with its bristles.
  let rings = '';
  let bristles = '';
  for (let i = 0; i < 4; i++) {
    const [rx, ry] = [mix(118, 74, i / 3), mix(122, 40, i / 3)];
    const count = 30 - i * 5;
    for (let n = 0; n < count; n++) {
      const a = Math.PI * (1.04 + (0.92 * (n + 0.5)) / count);
      const [x, y] = [rx * Math.cos(a), 0 + ry * Math.sin(a)];
      const long = i === 0 ? 24 : 15;
      const line: Point[] = [[x, y], [x + long * 0.5 * Math.cos(a), y + long * 0.5 * Math.sin(a) - 1], [x + long * Math.cos(a) * 1.1, y + long * Math.sin(a) - 5]];
      if (i === 0) bristles += wedge(line, 2.8);
      else rings += wedge(line, 2);
    }
    if (i > 0) rings += ribbon(Array.from({ length: 41 }, (_, n): Point => { const a = Math.PI * (1.02 + (0.96 * n) / 40); return [rx * Math.cos(a), ry * Math.sin(a)]; }), (t) => 2.4 * Math.sin(Math.PI * t) + 0.4).outline;
  }
  return (
    stroke(bristles, 7, BLACK) +
    cut(bristles) +
    rimmed(BACK, 6) +
    cut(rings) +
    rimmed(HEAD, 6) +
    both(
      // Two pale slits, which see nothing, and the pits its feelers are sunk in.
      cut('M30 18C40 12 50 18 52 28C44 32 34 30 30 18Z') + `<circle cx="17" cy="38" r="7.5" fill="none" stroke="${PAPER}" stroke-width="3"/>` + stroke('M20 42L30 56', 3) + cut(wedge([[12, -8], [30, -6], [46, 6]], 2.6) + wedge([[56, 44], [46, 60], [28, 72]], 2.6)),
    ) +
    cut('M-13 62Q0 56 13 62L7 92H-7Z') +
    stroke('M0 66V90', 2.6, BLACK)
  );
}

const drop = ([x, y]: Point, s: number): string => {
  const shape = `M${x} ${y - 22 * s}C${x + 8 * s} ${y - 8 * s} ${x + 15 * s} ${y} ${x + 15 * s} ${y + 8 * s}A${15 * s} ${15 * s} 0 0 1 ${x - 15 * s} ${y + 8 * s}C${x - 15 * s} ${y} ${x - 8 * s} ${y - 8 * s} ${x} ${y - 22 * s}Z`;
  return block(shape, 9) + fill(shape, HONEY);
};

/** Braula, as large as it feels: sat where Hekate should be, all its legs round the snake, eating what the snake was given. */
function braulaBefore(): string {
  const sides = (d: string) => `<g>${d}</g><g transform="matrix(-1 0 0 1 480 0)">${d}</g>`;
  return plate(
    cut(rays([240, 200], 72, [196, 214], [480, 340], [5.4, 3])) +
      `<circle cx="240" cy="180" r="186" fill="${BLACK}"/>` +
      sides(clasp([[306, 170], [404, 176], [452, 300], [404, 420]], 15)) +
      sides(clasp([[300, 200], [380, 224], [408, 330], [348, 440]], 14)) +
      coiled(0.64) +
      face('heavy') +
      placed(louse(), [240, 190], 0, 1.3) +
      sides(clasp([[330, 236], [366, 282], [346, 338], [302, 356]], 11)) +
      // What it feeds with, down to the drop at the snake's lips.
      stroke('M240 306C245 330 236 350 240 376', 16, BLACK) +
      stroke('M240 306C245 330 236 350 240 376', 7) +
      drop([240, 398], 1.05),
  );
}

/** Freed: the snake with the drop its own, Hekate on its brow again, and Braula at its true size on the old skin. */
function braulaAfter(): string {
  return plate(cut(rays([240, 200], 72, [168, 186], [480, 340], [5.4, 3])) + placed(coiled(0.72), [0, -26]) + placed(placed(wings() + face('open') + hekate('freed'), [0, 0]), [0, -26]) + drop([240, 386], 1.05) + shed(curve([[-10, 590], [60, 566], [140, 584], [220, 566], [300, 584], [380, 564], [490, 586]]), 17) + placed(louse() + both(stroke('M80 40L128 66M60 56L92 96M30 66L44 108', 18, BLACK) + stroke('M80 40L128 66M60 56L92 96M30 66L44 108', 9)), [392, 540], 4, 0.2));
}

export const HOLLOWS: Readonly<Record<string, () => string>> = { 'galleria-before': galleriaBefore, 'galleria-after': galleriaAfter, 'braula-before': braulaBefore, 'braula-after': braulaAfter };
