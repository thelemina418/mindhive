/** Aethina (#347): the small hive beetle, whose young carry a yeast that sours the honey they feed in and runs it out of the comb. The middle of the Oak, before it is freed and after. */
import { worker } from './creatures';
import { shed, snake } from './figures';
import { both } from './growing';
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, rays, ribbon, rimmed, stroke, within, type Point } from './line';

const ring = ([x, y]: Point, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const FEELER = 'M34 6C58 8 78 -4 90 -26';
const CLUB = 'M-13 -9H13V7H-13ZM-15 11H15V25H-15ZM-12 29H12Q10 45 0 47Q-10 45 -12 29Z';

function foreleg(): string {
  const leg = ribbon(curve([[70, 20], [120, 40], [144, 78], [106, 118]], 10), (t) => mix(10, 5, t));
  return block(leg.outline, 9) + rimmed(leg.outline, 3.4) + stroke('M94 130L104 118L112 133', 3.6);
}

/** The beetle, face on, its back a dome 250 across. */
function beetle(): string {
  const SHELL = 'M-124 24C-134 -70 -78 -128 0 -128C78 -128 134 -70 124 24C70 40 -70 40 -124 24Z';
  const COLLAR = 'M-96 30C-102 -28 -56 -58 0 -58C56 -58 102 -28 96 30C54 46 -54 46 -96 30Z';
  const HEAD = 'M-52 30C-56 2 -30 -12 0 -12C30 -12 56 2 52 30C48 62 24 76 0 78C-24 76 -48 62 -52 30Z';
  const rnd = numbers(14);
  let pits = '';
  for (let i = 0; i < 90; i++) {
    const [a, r] = [Math.PI * rnd(1.05, 1.95), rnd(0.82, 1.02)];
    pits += ring([114 * r * Math.cos(a), 26 + 146 * r * Math.sin(a) * 0.98], rnd(1.2, 2.2));
  }
  let small = '';
  for (let i = 0; i < 46; i++) { const a = Math.PI * rnd(1.06, 1.94); const r = rnd(0.62, 0.9); small += ring([92 * r * Math.cos(a), 32 + 86 * r * Math.sin(a)], rnd(1, 1.8)); }
  return (
    rimmed(SHELL, 5) +
    clipped('shell', SHELL, cut(pits) + stroke('M0 -130V-50', 3)) +
    stroke('M-108 -16C-100 -72 -56 -108 -16 -114', 5) +
    // Its forelegs, over the rim of the cell.
    both(foreleg()) +
    block(COLLAR, 9) +
    rimmed(COLLAR, 4) +
    cut(small) +
    // Its feelers, each ending in a club of three.
    both(stroke(FEELER, 13, BLACK) + stroke(FEELER, 5) + placed(block(CLUB, 9) + cut(CLUB), [92, -30], 206, 0.86)) +
    block(HEAD, 9) +
    rimmed(HEAD, 4) +
    both(cut('M30 8C46 8 52 22 47 38C36 36 26 24 30 8Z') + fill(ring([41, 23], 4.4), BLACK) + block('M4 60C24 58 32 74 22 92C14 96 8 88 10 80Z', 7) + cut('M4 60C24 58 32 74 22 92C14 96 8 88 10 80Z')) +
    stroke('M-22 40Q0 52 22 40M-12 6Q0 12 12 6', 2.6)
  );
}

/** One of its young along `line`, ringed. */
function grub(line: readonly Point[], half: number): string {
  const r = ribbon(curve(line, 10), (t) => half * Math.sin(Math.PI * within(t, 0.1, 0.9)) ** 0.4);
  const rings = Array.from({ length: 9 }, (_, i) => path([r.at(r.length * (0.1 + i * 0.095), -0.92), r.at(r.length * (0.12 + i * 0.095), 0.92)], true)).join('');
  const head = r.at(r.length, 0);
  return block(r.outline, 8) + cut(r.outline) + stroke(rings, 1.9, BLACK) + `<circle cx="${head[0]}" cy="${head[1]}" r="${half * 0.72}" fill="${BLACK}" stroke="${PAPER}" stroke-width="2"/>`;
}

/** Comb over the whole wall but where something else is. */
function wall(r: number, clear: (at: Point) => boolean, each: (at: Point) => string): string {
  let d = '';
  for (let j = -1; j * r * 1.5 < 640; j++) for (let i = -1; i * r * Math.sqrt(3) < 520; i++) { const at: Point = [(i + (Math.abs(j) % 2) / 2) * r * Math.sqrt(3), j * r * 1.5]; if (!clear(at)) d += each(at); }
  return d;
}

/** Left open: the great cell gone to froth, running over, and Aethina at the rim of it. */
function aethinaBefore(): string {
  const rnd = numbers(51);
  const cell: Point = [240, 372];
  const inner = path(hexagon(cell, 112));
  // What has run out of it, in strings down the wall.
  let runs = '';
  for (const [x, long, half] of [[146, 150, 10], [174, 92, 7], [204, 138, 11], [262, 104, 9], [292, 142, 10], [322, 88, 7], [342, 156, 9]] as const) {
    const top = 496 - Math.abs(x - 240) * 0.5;
    runs += ribbon(curve([[x, top - 26], [x + 2, top + long * 0.4], [x - 1, top + long]], 10), (t) => half * (t < 0.75 ? 1 - 0.55 * t : 0.6 + 0.5 * Math.sin(((t - 0.75) / 0.25) * Math.PI))).outline;
  }
  const froth = Array.from({ length: 34 }, (_, i) => { const x = 140 + i * 6.1 + rnd(-3, 3); const r = rnd(8, 17); return block(ring([x, 326 + rnd(-9, 9)], r + 1.6)) + cut(ring([x, 326 + rnd(-9, 9)], r)); }).join('');
  const bubbles = Array.from({ length: 34 }, () => { const at: Point = [rnd(150, 330), rnd(352, 470)]; const r = rnd(2.6, 8.4); return `<circle cx="${at[0]}" cy="${at[1]}" r="${r}" fill="none" stroke="${BLACK}" stroke-width="2.4"/>`; }).join('');
  return plate(
    stroke(wall(36, ([x, y]) => Math.hypot(x - 240, (y - 290) * 0.8) < 176, (at) => path(hexagon(at, 31.5))), 3.4) +
      `<ellipse cx="240" cy="290" rx="196" ry="244" fill="${BLACK}"/>` +
      cut(rays([240, 190], 34, [150, 158], [214, 186], [5.4, 3.3])) +
      block(runs, 7) +
      cut(runs) +
      block(path(hexagon(cell, 142)), 10) +
      cut(path(hexagon(cell, 136))) +
      fill(path(hexagon(cell, 121)), BLACK) +
      clipped('vat', inner, `<path d="M100 330H380V520H100Z" fill="${HONEY}"/>` + bubbles + froth) +
      placed(beetle(), [240, 196], 0, 1.08) +
      grub([[396, 306], [418, 330], [414, 366], [392, 388]], 11) +
      grub([[74, 300], [54, 330], [64, 364], [90, 372]], 11) +
      grub([[404, 470], [436, 462], [452, 490], [436, 516]], 11) +
      grub([[388, 548], [412, 562], [440, 552], [462, 566]], 10) +
      snake(curve([[232, 660], [200, 606], [140, 618], [88, 600], [62, 560], [70, 524], [86, 502]]), { widest: 16, neck: 12, step: 14, rim: 8, head: 1.16, turn: -34, crowned: 0.6, skin: 0.95 }),
  );
}

/** Freed: every cell capped but one, the bees at the last of it, and the snake round them, white. */
function aethinaAfter(): string {
  const middle: Point = [240, 326];
  const r = 27;
  const capped = (at: Point, size = r): string => cut(path(hexagon(at, size - 2.6))) + stroke(`M${at[0] - size * 0.5} ${at[1] + size * 0.18}Q${at[0]} ${at[1] - size * 0.42} ${at[0] + size * 0.5} ${at[1] + size * 0.18}M${at[0] - size * 0.26} ${at[1] + size * 0.42}Q${at[0]} ${at[1] + size * 0.14} ${at[0] + size * 0.26} ${at[1] + size * 0.42}`, 2, BLACK);
  let comb = '';
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      const at: Point = [middle[0] + (i + (Math.abs(j) % 2) / 2) * r * Math.sqrt(3), middle[1] + j * r * 1.5];
      const far = Math.hypot(at[0] - middle[0], at[1] - middle[1]);
      if (far > 5 && far < 148) comb += capped(at);
    }
  const round = Array.from({ length: 121 }, (_, i): Point => { const a = mix(-Math.PI / 2 + 0.34, Math.PI * 1.5 - 0.16, i / 120); return [middle[0] + 194 * Math.cos(a), middle[1] + 194 * Math.sin(a)]; });
  const bees = [18, 138, 258].map((a) => placed(worker(), [middle[0] + 50 * Math.cos((a * Math.PI) / 180), middle[1] + 50 * Math.sin((a * Math.PI) / 180)], a + 180, 1.08)).join('');
  return plate(
    cut(rays(middle, 50, [232, 240], [460, 330], [7.5, 4.5])) +
      comb +
      cut(path(hexagon(middle, r))) +
      fill(path(hexagon(middle, r - 4)), BLACK) +
      fill(path(hexagon(middle, r - 7)), HONEY) +
      bees +
      snake(round, { widest: 22, neck: 17, step: 19, rim: 8, head: 1.6, turn: -6, crowned: 0.62, skin: 'white' }) +
      shed(curve([[-10, 588], [80, 572], [170, 590], [260, 574], [350, 590], [490, 570]]), 12),
  );
}

export const AETHINA = { 'aethina-before': aethinaBefore, 'aethina-after': aethinaAfter };
