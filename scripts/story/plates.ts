/** The story's plates (ADR 0042), each a scene cut from black. */
import { body, coiled, crowned, face, flying, fromAbove, hekate, profile, shed, TONGUE, wings } from './figures';
import { fromBehind, warrior } from './heroes';
import { BLACK, block, clipped, curve, cut, dot, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, rays, ribbon, rimmed, stroke, wedge, within, type Point } from './line';
import { atWork, herSigil, lullaby, theTemple, theWinter } from './meetings';

/** Where the ground begins, unless a plate sets its own. */
const GROUND = 478;

/** The waste: the ground cracked into cells, seen from low, from `y` down. */
function waste(y: number): string {
  const cells: Point[][] = [];
  for (let row = 0; row < 9; row++)
    for (let c = -9; c < 10; c++)
      cells.push(
        hexagon([(c + (row % 2) / 2) * Math.sqrt(3), row * 1.5], 1).map(([x, z]) => {
          const down = (z + 1) ** 2 * 0.55 + z * 3;
          return [215 + x * (17 + z * 2.7) + Math.sin(x * 9 + z) * 1.2, y + down + Math.cos(x * 5 + z * 3) * 0.8];
        }),
      );
  const seen = cells.filter((c) => c.every((p) => p[1] >= y + 1 && p[1] < 660));
  return fill(`M-10 ${y - 2}H490V620H-10Z`, PAPER) + stroke(seen.map((c) => path(c)).join(''), 2.6, BLACK);
}
/** The line where ground and tree meet, and the roots' knuckles along it. */
const meeting = (y: number): string => block(wedge([[-20, y], [120, y - 3], [288, y + 3], [400, y - 3], [500, y]], 6));

/** Bark: long cuts between the hollow's edge and beyond the plate's, on both sides. */
function bark(rnd: (a: number, b: number) => number, inner: (y: number, side: -1 | 1) => number, outer: (y: number, side: -1 | 1) => number, foot: number, half: readonly [number, number]): string {
  let d = '';
  for (const side of [-1, 1] as const)
    for (let i = 0; i < 8; i++)
      for (let y = rnd(-60, 10); y < foot; ) {
        const to = Math.min(foot + 8, y + rnd(56, 180));
        const line: Point[] = [];
        for (let q = y; q <= to; q += 16) line.push([mix(inner(q, side), outer(q, side), ((i + 0.5) / 8) ** 0.9) + 3 * Math.sin(q / 20 + i * 1.8), q]);
        if (line.length > 2) d += wedge(line, rnd(...half));
        y = to + rnd(5, 24);
      }
  return cut(d);
}

/** 1. The Oak, far off, and the snake small on the waste. */
function theWaste(): string {
  const rnd = numbers(77);
  const y = 430;
  const middle: Point = [262, y - 190];
  let limbs = '';
  const grow = ([x, top]: Point, turn: number, long: number, half: number, more: number): void => {
    const line: Point[] = [[x, top]];
    let [px, py, a] = [x, top, turn];
    for (let i = 0; i < 4; i++) {
      a += rnd(-0.24, 0.24);
      px += (Math.cos(a) * long) / 4;
      py += (Math.sin(a) * long) / 4;
      line.push([px, py]);
    }
    limbs += ribbon(curve(line, 8), (t) => mix(half, half * 0.55, t)).outline;
    const forks = more > 4 ? 3 : 2;
    if (more > 0) for (let i = 0; i < forks; i++) grow([px, py], a + (i - (forks - 1) / 2) * rnd(0.62, 0.95) + rnd(-0.12, 0.12) - (a + Math.PI / 2) * 0.12, long * rnd(0.68, 0.86), half * 0.56, more - 1);
  };
  grow([256, y - 96], -Math.PI / 2 - 0.85, 92, 17, 5);
  grow([262, y - 122], -Math.PI / 2 - 0.1, 72, 16, 5);
  grow([268, y - 96], -Math.PI / 2 + 0.8, 92, 17, 5);
  const side = (at: number, s: -1 | 1) => 262 + s * (34 + within((at - (y - 70)) / 75) ** 2 * 64 - within((y - 96 - at) / 44) ** 2 * 20);
  const heights = Array.from({ length: 31 }, (_, i) => y - 145 + i * 5);
  const trunk = path([...heights.map((h): Point => [side(h, -1), h]), ...heights.map((h): Point => [side(h, 1), h]).reverse()]);
  let grain = '';
  for (const u of [1, 3, 5, 13, 15, 17].map((k) => k / 18)) {
    const line: Point[] = [];
    for (let h = y - 100 + rnd(0, 20); h < y - 4; h += 12) line.push([mix(side(h, -1), side(h, 1), u), h]);
    grain += wedge(line, 2.2);
  }
  const track = 'M-10 590C40 604 70 566 116 574';
  return plate(
    `<circle cx="${middle[0]}" cy="${middle[1]}" r="196" fill="${PAPER}"/>` +
      cut(rays(middle, 76, [206, 214], [480, 330], [5.4, 3])) +
      block(limbs + trunk, 1.5) +
      cut(grain) +
      rimmed('M262 338C278 338 284 366 282 398L281 432H245L243 398C240 366 246 338 262 338Z', 2.6) +
      waste(y) +
      meeting(y) +
      stroke(track, 7, BLACK) +
      stroke(track, 2.4) +
      body(curve([[104, 574], [140, 582], [172, 560], [206, 566], [232, 546], [256, 548], [270, 528]]), 7.5, 5.6, 9, 5, [0]) +
      placed(profile(), [270, 526], -62, 0.56),
  );
}

/** 2. Inside: torn comb, and what lives there now. */
function theRot(): string {
  const rnd = numbers(41);
  const y = 520;
  const wall = (at: number, s: -1 | 1) => (s < 0 ? 96 + 16 * Math.sin(at / 80) : 392 + 14 * Math.sin(at / 66 + 2)) - s * within((150 - at) / 150) ** 2 * 68 + s * within((at - 440) / 120) ** 2 * 55;
  const out = (at: number, s: -1 | 1) => (s < 0 ? -20 : 500) + s * Math.max(0, at - 440) * 0.5;
  const heights = Array.from({ length: 68 }, (_, i) => -10 + i * 8);
  const hollow = path([...heights.map((h): Point => [wall(h, -1), h]), ...heights.map((h): Point => [wall(h, 1), h]).reverse()]);
  let [whole, torn] = ['', ''];
  const across = 17 * Math.sqrt(3);
  for (let j = 0; j < 11; j++)
    for (let i = -6; i <= 6; i++) {
      const [x, at] = [244 + (i + (j % 2) / 2) * across, 6 + j * 25.5];
      const reach = mix(250, 40, Math.abs(x - 226) / 150) + 34 * Math.sin(x / 17);
      if (at > reach || x < wall(at, -1) + 22 || x > wall(at, 1) - 22) continue;
      const edge = at > reach - 46;
      if (edge && rnd(0, 1) < 0.34) continue;
      if (edge) torn += path(hexagon([x, at], 14.8));
      else whole += path(hexagon([x, at], 14.8));
    }
  const falling = ([[170, 268, 9, 0.3], [262, 300, 8, 1], [300, 226, 10, 0.2], [214, 340, 7, 0.7], [322, 318, 6, 1.4], [180, 392, 6, 0.4]] as const).map(([x, at, r, turn]) => path(hexagon([x, at], r, turn, r > 7 ? 5 : 6), r > 7)).join('');
  const eyes = ([[150, 340], [338, 250], [286, 372], [128, 430], [352, 404], [232, 412], [318, 452], [188, 300], [250, 326], [362, 330], [156, 470], [270, 452]] as const)
    .map(([x, at], i) => {
      const [gap, r] = i % 3 ? [6.5, 3.1] : [9, 4.4];
      return [-1, 1].map((s) => `M${(x + s * gap - r).toFixed(1)} ${at}a${r} ${(r * 0.72).toFixed(1)} ${s * 14} 1 0 ${2 * r} 0a${r} ${(r * 0.72).toFixed(1)} ${s * 14} 1 0 ${-2 * r} 0Z`).join('');
    })
    .join('');
  return plate(
    bark(rnd, wall, out, 540, [2.6, 6]) +
      rimmed(hollow, 3) +
      stroke(whole, 2.6) +
      stroke(torn, 1.3) +
      stroke(falling, 1.8) +
      cut(eyes) +
      waste(y) +
      meeting(y) +
      body(curve([[70, 585], [120, 574], [166, 588], [214, 574], [246, 584], [262, 556], [246, 530], [250, 508]]), 9.5, 7, 10, 5.5, [-0.45, 0.45]) +
      placed(fromAbove, [250, 506], -94, 0.72),
  );
}

/** The hollow of the Oak's trunk that Hekate comes out of, and the Gate's: its edge at a height. */
const doorway = (at: number, side: -1 | 1): number => 288 + 12 * Math.sin(at / 90) + side * 92 * Math.sin(Math.PI * 0.8 * within((at - 28) / (GROUND - 22)) ** 0.9) ** 0.55 * (1 + 0.08 * Math.sin(at / 37 + side));
const doorPath = (grow: number): string => {
  const heights = Array.from({ length: 91 }, (_, i) => mix(28, GROUND + 4, (i / 90) ** 2));
  return path([...heights.map((h): Point => [doorway(h, -1) - grow, h - grow]), ...heights.map((h): Point => [doorway(h, 1) + grow, h - grow]).reverse()]);
};

/** 3. A bee comes out of the dark. */
function sheArrives(): string {
  const rnd = numbers(23);
  const trunk = (at: number, s: -1 | 1) => (s < 0 ? 70 + 14 * Math.sin(at / 70) : 462 + 10 * Math.sin(at / 60 + 1)) + s * within((at - 300) / 190) ** 2.4 * 140;
  let sky = '';
  for (let y = 8; y < GROUND - 20; y += 11) {
    const edge = trunk(y, -1) - 8;
    if (edge > 20) sky += wedge([[-14, y], [edge / 2, y + rnd(-1, 1)], [edge - rnd(0, 8), y]], 2.4);
  }
  return plate(
    bark(rnd, (h, s) => (h < 28 ? 288 + s * 6 : doorway(h, s)), trunk, GROUND, [2.2, 5.2]) +
      cut(sky) +
      rimmed(doorPath(2), 2.5) +
      waste(GROUND) +
      meeting(GROUND) +
      clipped('door', doorPath(-4), cut(rays([322, 180], 46, [86, 98], [236, 156], [3.4, 2.2]))) +
      `<g transform="translate(330 190) scale(-.98 .98) rotate(28)">${flying()}</g>` +
      body(curve([[452, 512], [404, 536], [340, 520], [272, 540], [196, 566], [112, 566], [60, 528], [84, 482], [132, 456], [150, 412], [134, 368], [156, 330]]), 15, 10.5, 14, 7) +
      placed(profile() + TONGUE, [157, 328], -46, 1.12),
  );
}

/** 4. The crowned serpent. */
const theCrown = (): string => plate(cut(rays([240, 190], 72, [158, 176], [470, 330], [5.4, 3])) + coiled() + wings() + face() + hekate('stripes'));

/** 5. Inside out: the snake round its own comb, and one drop in it. */
function insideOut(): string {
  const middle: Point = [240, 300];
  const [x, y] = middle;
  let comb = '';
  const r = 27;
  for (let j = -5; j <= 5; j++)
    for (let i = -5; i <= 5; i++) {
      const at: Point = [x + (i + (Math.abs(j) % 2) / 2) * r * Math.sqrt(3), y + j * r * 1.5];
      const far = Math.hypot(at[0] - x, at[1] - y);
      if (far > 5 && far < 148) comb += stroke(path(hexagon(at, r - 3.4)), Number(mix(5, 0.9, within((far - 40) / 108)).toFixed(1)));
    }
  const ring = Array.from({ length: 121 }, (_, i): Point => {
    const a = mix(-Math.PI / 2 + 0.12, Math.PI * 1.5 - 0.2, i / 120);
    return [x + 200 * Math.cos(a), y + 200 * Math.sin(a)];
  });
  const end = ring.at(-1)!;
  return plate(
    cut(rays(middle, 90, [236, 244], [460, 330], [5, 3])) +
      comb +
      fill(path(hexagon(middle, r - 1)), HONEY) +
      block(`M${x} ${y - 19}C${x + 7} ${y - 8} ${x + 13} ${y - 1} ${x + 13} ${y + 6}A13 13 0 0 1 ${x - 13} ${y + 6}C${x - 13} ${y - 1} ${x - 7} ${y - 8} ${x} ${y - 19}Z`) +
      cut(`M${x} ${y - 13}C${x + 5} ${y - 5} ${x + 9} ${y} ${x + 9} ${y + 6}A9 9 0 0 1 ${x - 9} ${y + 6}C${x - 9} ${y} ${x - 5} ${y - 5} ${x} ${y - 13}Z`) +
      body(ring, 20, 15, 18, 8) +
      placed(profile(false), [end[0] - 6, end[1] + 2], -12, 1.45),
  );
}

/** One tongue of fire from `foot`, `tall`, bending as it goes up and curling `lean` at its tip. */
function tongue([x, y]: Point, wide: number, tall: number, lean: number): string {
  const spine = curve([[x, y], [x - lean * 0.55, y - tall * 0.3], [x + lean * 0.4, y - tall * 0.66], [x + lean * 1.5, y - tall]], 8);
  return ribbon(spine, (t) => wide * (1 - t) ** 0.85 * (1 + 0.55 * Math.sin(Math.PI * within(t * 1.7)))).outline;
}

const ARCH_FOOT = 452;
/** The Gate's opening, `grow` wider all round. */
const arch = (grow: number): string => `M${118 - grow} ${ARCH_FOOT}V240C${118 - grow} ${130 - grow} ${180 - grow * 0.4} ${84 - grow} 240 ${64 - grow * 1.3}C${300 + grow * 0.4} ${84 - grow} ${362 + grow} ${130 - grow} ${362 + grow} 240V${ARCH_FOOT}Z`;

/** The Gate, in the Oak's roots: one scene, burning before it is passed and burnt out after, then with the Warrior in it, and going in. */
function theGate(as: 'burning' | 'passed' | 'guarded' | 'entered'): string {
  const burning = as === 'burning';
  const rnd = numbers(101);
  // The roots that make it, cut along the arch.
  let roots = '';
  for (let i = 0; i < 7; i++)
    for (const s of [-1, 1])
      for (let t = rnd(0, 0.08); t < 1; ) {
        const to = Math.min(1, t + rnd(0.16, 0.42));
        const line: Point[] = [];
        for (let q = t; q <= to; q += 0.03) {
          const grow = 24 + i * 21 + 3 * Math.sin(q * 16 + i * 2);
          line.push(q < 0.55 ? [240 + s * (122 + grow + within((0.2 - q) / 0.2) ** 2 * 46), mix(ARCH_FOOT + 6, 240, q / 0.55)] : [240 + s * (122 + grow) * Math.cos(((q - 0.55) / 0.45) * (Math.PI / 2)), 240 - (176 + grow * 1.1) * Math.sin(((q - 0.55) / 0.45) * (Math.PI / 2))]);
        }
        if (line.length > 2) roots += wedge(line, rnd(2.4, 5.4));
        t = to + rnd(0.02, 0.06);
      }
  let inside = '';
  if (burning) {
    const fires = (count: number, tall: readonly [number, number], wide: readonly [number, number]) => Array.from({ length: count }, (_, i) => tongue([mix(122, 358, (i + 0.5) / count) + rnd(-6, 6), ARCH_FOOT + 8], rnd(...wide), rnd(...tall) * (1 - 0.5 * Math.abs((i + 0.5) / count - 0.5)), (i % 2 ? 1 : -1) * rnd(14, 30)));
    const back = fires(8, [390, 470], [20, 27]);
    const mid = fires(7, [270, 350], [17, 23]);
    const front = fires(8, [130, 210], [11, 16]);
    inside = back.map((d) => cut(d)).join('') + mid.map((d) => block(d, 5) + fill(d, HONEY)).join('') + front.map((d) => block(d, 4) + cut(d)).join('');
    inside += cut(Array.from({ length: 26 }, () => path(hexagon([rnd(130, 350), rnd(84, 190)], rnd(1.4, 3.4), rnd(0, 1)))).join(''));
  } else if (as === 'guarded') inside = placed(warrior(), [240 - 240 * 0.88, 32], 0, 0.88);
  else {
    // Past it: a way of cells going up into the dark, each fainter, and ash coming down.
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      inside += stroke(path(hexagon([240 + 26 * Math.sin(i * 1.15), mix(400, 118, k ** 0.8)], mix(27, 7, k ** 0.7), 0)), Number(mix(4, 1, k).toFixed(1)));
    }
    inside += dot([240 + 26 * Math.sin(8 * 1.15), 118], 3.4);
    inside += cut(Array.from({ length: 60 }, () => path(hexagon([rnd(124, 356), rnd(80, 440)], rnd(0.9, 2.3), rnd(0, 1)))).join(''));
    if (as === 'entered') inside += placed(fromBehind(), [312, 366], -12, 0.72);
  }
  const before = body(curve([[40, 588], [112, 568], [186, 588], [262, 572], [296, 540], [262, 512], [214, 494], [222, 458], [240, 430]]), 15, 12, 14, 7) + crowned([240, 414], 0, 0.3, 'small');
  const after =
    shed(curve([[34, 566], [104, 542], [172, 572], [240, 550], [308, 576], [380, 552], [446, 574]]), 14) +
    body(curve([[300, 520], [262, 510], [226, 488], [236, 456], [272, 432], [266, 398], [230, 376], [226, 344], [240, 318]]), 15, 12, 14, 7) +
    crowned([240, 302], 0, 0.3, 'small');
  // Beside a Hero it stands off to the left, so neither covers the other.
  const beside = body(curve([[430, 584], [350, 570], [282, 590], [210, 574], [170, 588], [112, 580], [92, 552], [110, 530]]), 14, 11, 14, 7) + crowned([112, 512], 14, 0.29, 'small');
  return plate(cut(roots) + block(arch(12)) + rimmed(arch(6), 3) + clipped('arch', arch(2), inside) + waste(ARCH_FOOT) + meeting(ARCH_FOOT) + (as === 'passed' ? after : burning ? before : beside));
}

/** Every plate, by the name of its file. */
export const PLATES: Readonly<Record<string, () => string>> = {
  'the-waste': theWaste,
  'the-rot': theRot,
  'she-arrives': sheArrives,
  'the-crown': theCrown,
  'inside-out': insideOut,
  'her-sigil': herSigil,
  'gate-before': () => theGate('burning'),
  'gate-after': () => theGate('passed'),
  'warrior-guard': () => theGate('guarded'),
  'warrior-in': () => theGate('entered'),
  'architect-work': atWork,
  'architect-temple': theTemple,
  'matriarch-cells': lullaby,
  'matriarch-winter': theWinter,
};
