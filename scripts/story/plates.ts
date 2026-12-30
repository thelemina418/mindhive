/** The story's plates (ADR 0042), each a scene cut from black. */
import { coiled, face, flying, hekate, shed, snake, wings } from './figures';
import { onGuard, warrior } from './heroes';
import { ACHERONTIA } from './acherontia';
import { AETHINA } from './aethina';
import { combRestored, oldComb } from './comb';
import { theCrossroads } from './crossroads';
import { DESK_PLATE } from './desk';
import { HOLLOWS } from './hollows';
import { MELLIVORA } from './mellivora';
import { MEROPS } from './merops';
import { PHILANTHUS } from './philanthus';
import { BLACK, block, clipped, curve, cut, dot, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, rays, ribbon, rimmed, stroke, wedge, within, type Point } from './line';
import { atWork, herSigil, lullaby, theTemple, theWinter } from './meetings';
import { passage } from './seal';
import { TITLE_PLATE } from './title';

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
      snake(curve([[104, 574], [140, 582], [172, 560], [206, 566], [232, 546], [256, 548], [270, 526]]), { widest: 7.5, neck: 5.6, step: 9, rim: 5, rows: [0], head: 0.6, turn: -56 }),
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
      snake(curve([[70, 585], [120, 574], [166, 588], [214, 574], [246, 584], [262, 556], [246, 530], [250, 508]]), { widest: 9.5, neck: 7, step: 10, rim: 5.5, rows: [-0.45, 0.45], head: 0.78, turn: -92, as: 'above' }),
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
      snake(curve([[452, 512], [404, 536], [340, 520], [272, 540], [196, 566], [112, 566], [60, 528], [84, 482], [132, 456], [150, 412], [134, 368], [156, 330]]), { widest: 15, neck: 11.5, step: 14, rim: 7, head: 1.16, turn: -46, as: 'tasting' }),
  );
}

/** 4. The crowned serpent. */
const theCrown = (): string => plate(cut(rays([240, 190], 72, [158, 176], [470, 330], [5.4, 3])) + coiled() + wings() + face() + hekate('stripes'));

/** 5. Inside out: the snake round its own comb, and one cell of honey in it. */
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
  return plate(
    cut(rays(middle, 90, [236, 244], [460, 330], [5, 3])) +
      comb +
      fill(path(hexagon(middle, r - 1)), HONEY) +
      snake(ring, { widest: 20, neck: 15, step: 18, rim: 8, head: 1.45, turn: -8, as: 'asleep' }),
  );
}

/** One tongue of fire from `foot`, `tall`, bending as it goes up and curling `lean` at its tip. */
function tongue([x, y]: Point, wide: number, tall: number, lean: number): string {
  const spine = curve([[x, y], [x - lean * 0.55, y - tall * 0.3], [x + lean * 0.4, y - tall * 0.66], [x + lean * 1.5, y - tall]], 8);
  return ribbon(spine, (t) => wide * (1 - t) ** 0.85 * (1 + 0.55 * Math.sin(Math.PI * within(t * 1.7)))).outline;
}

const ARCH_FOOT = 452;
/** The Gate's opening, `grow` wider all round. */
const arch = (grow: number, foot = ARCH_FOOT): string => `M${118 - grow} ${foot}V240C${118 - grow} ${130 - grow} ${180 - grow * 0.4} ${84 - grow} 240 ${64 - grow * 1.3}C${300 + grow * 0.4} ${84 - grow} ${362 + grow} ${130 - grow} ${362 + grow} 240V${foot}Z`;

/** The roots that make the Gate, cut along its arch. */
function arched(rnd: (a: number, b: number) => number): string {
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
  return cut(roots);
}

/** The Gate, in the Oak's roots: one scene, burning before it is passed and burnt out after, and as the Warrior kept it. */
function theGate(as: 'burning' | 'passed' | 'kept'): string {
  const burning = as === 'burning';
  const rnd = numbers(101);
  const roots = arched(rnd);
  let inside = '';
  if (burning) {
    const fires = (count: number, tall: readonly [number, number], wide: readonly [number, number]) => Array.from({ length: count }, (_, i) => tongue([mix(122, 358, (i + 0.5) / count) + rnd(-6, 6), ARCH_FOOT + 8], rnd(...wide), rnd(...tall) * (1 - 0.5 * Math.abs((i + 0.5) / count - 0.5)), (i % 2 ? 1 : -1) * rnd(14, 30)));
    const back = fires(8, [390, 470], [20, 27]);
    const mid = fires(7, [270, 350], [17, 23]);
    const front = fires(8, [130, 210], [11, 16]);
    inside = back.map((d) => cut(d)).join('') + mid.map((d) => block(d, 5) + fill(d, HONEY)).join('') + front.map((d) => block(d, 4) + cut(d)).join('');
    inside += cut(Array.from({ length: 26 }, () => path(hexagon([rnd(130, 350), rnd(84, 190)], rnd(1.4, 3.4), rnd(0, 1)))).join(''));
  } else if (as === 'kept') inside = watched(numbers(7)) + placed(onGuard(), [240, ARCH_FOOT + 2], 0, 0.86);
  else {
    // Past it: a way of cells going up into the dark, each fainter, and ash coming down.
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      inside += stroke(path(hexagon([240 + 26 * Math.sin(i * 1.15), mix(400, 118, k ** 0.8)], mix(27, 7, k ** 0.7), 0)), Number(mix(4, 1, k).toFixed(1)));
    }
    inside += dot([240 + 26 * Math.sin(8 * 1.15), 118], 3.4);
    inside += cut(Array.from({ length: 60 }, () => path(hexagon([rnd(124, 356), rnd(80, 440)], rnd(0.9, 2.3), rnd(0, 1)))).join(''));
  }
  const before = snake(curve([[24, 586], [96, 566], [176, 590], [262, 578], [308, 546], [274, 514], [206, 500], [178, 464], [196, 424], [212, 396]]), { widest: 17, neck: 13, step: 14, rim: 7, head: 1.4, turn: -24, crowned: 0.62 });
  const after =
    shed(curve([[34, 566], [104, 542], [172, 572], [240, 550], [308, 576], [380, 552], [446, 574]]), 14) +
    snake(curve([[318, 520], [272, 512], [222, 492], [214, 456], [252, 428], [262, 392], [224, 362], [208, 330], [228, 304]]), { widest: 16, neck: 12.5, step: 14, rim: 7, head: 1.3, turn: -30, crowned: 0.62 });
  return plate(roots + block(arch(12)) + rimmed(arch(6), 3) + clipped('arch', arch(2), inside) + waste(ARCH_FOOT) + meeting(ARCH_FOOT) + (as === 'passed' ? after : burning ? before : ''));
}

/** What was behind the Warrior all the while: eyes, close together and no two pairs alike. */
function watched(rnd: (a: number, b: number) => number): string {
  const taken: (readonly [number, number, number])[] = [];
  let d = '';
  for (let i = 0; i < 2400 && taken.length < 30; i++) {
    const size = mix(26, 5.5, within(i / 1400) ** 0.45);
    // Whole inside the arch.
    const y = rnd(110, 430);
    const room = 112 * within((y - 70) / 150) ** 0.6 - size * 1.7;
    const x = 240 + rnd(-room, room);
    if (Math.abs(x - 240) < 60 + size * 1.7 && y > 200 - size) continue;
    if (taken.some(([a, b, s]) => Math.hypot(a - x, (b - y) * 1.5) < (s + size) * 1.4)) continue;
    taken.push([x, y, size]);
    const lean = rnd(-9, 9);
    d += [-1, 1].map((s) => placed(cut(`M${-size * 0.72} 0Q0 ${-size * 0.95} ${size * 0.72} ${s * -size * 0.1}Q0 ${size * 0.7} ${-size * 0.72} 0Z`) + (size > 6 ? block(`M0 ${-size * 0.3}V${size * 0.2}`, size * 0.24) : ''), [x + s * size * 0.92, y + s * lean * size * 0.02], lean + s * 8)).join('');
  }
  return d;
}

/** The Warrior at the burnt-out Gate, and the snake held off at the sting's point. */
function atSting(): string {
  const rnd = numbers(101);
  return plate(
    placed(arched(rnd) + block(arch(12, 600)) + rimmed(arch(6, 600), 2.4), [-72, 6], 0, 1.3) +
      placed(warrior([244, 466], 196), [92, 22]) +
      snake(curve([[290, 650], [240, 606], [170, 618], [100, 596], [66, 544], [84, 486], [78, 440], [92, 410]]), { widest: 20, neck: 15, step: 16, rim: 8, head: 1.56, turn: -8, crowned: 0.62 }),
  );
}

/** Every plate, by the name of its file, the title page's picture, and her sigil as it passes. */
export const PLATES: Readonly<Record<string, () => string>> = {
  ...TITLE_PLATE,
  ...DESK_PLATE,
  'the-waste': theWaste,
  'the-rot': theRot,
  'she-arrives': sheArrives,
  'the-crown': theCrown,
  'inside-out': insideOut,
  'her-sigil': herSigil,
  'gate-before': () => theGate('burning'),
  'gate-after': () => theGate('passed'),
  'warrior-sting': atSting,
  'warrior-watch': () => theGate('kept'),
  'architect-work': atWork,
  'architect-temple': theTemple,
  'matriarch-cells': lullaby,
  'matriarch-winter': theWinter,
  crossroads: theCrossroads,
  'old-comb': oldComb,
  'comb-restored': combRestored,
  ...HOLLOWS,
  ...ACHERONTIA,
  ...MEROPS,
  ...AETHINA,
  ...PHILANTHUS,
  ...MELLIVORA,
  passage,
};
