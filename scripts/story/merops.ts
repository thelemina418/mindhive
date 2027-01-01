/** Merops (#347): the bee-eater, which takes a bee on the wing and beats it on its perch until the venom is out of it. Before it is freed and after. */
import { worker } from './creatures';
import { shed, snake } from './figures';
import { bloom, leaf } from './growing';
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, rays, ribbon, rimmed, stroke, wedge, type Point } from './line';

/** Rows of feathers, each a scallop, laid over `within`. */
function scallops(id: string, to: string, rows: readonly [y: number, x0: number, x1: number][], r: number): string {
  let d = '';
  for (const [j, [y, x0, x1]] of rows.entries()) for (let x = x0 + ((j % 2) * r) / 1; x <= x1; x += r * 2) d += `M${x - r} ${y}q${r} ${r * 1.7} ${2 * r} 0`;
  return clipped(id, to, stroke(d, 2.4, BLACK));
}

const BODY = 'M170 124C190 98 232 84 264 110C292 136 296 172 312 214C334 268 360 306 366 356C370 396 352 424 326 428C272 424 214 388 196 322C184 278 190 232 184 196C172 186 160 172 158 160Z';
const WING = 'M282 176C334 202 384 276 404 356C414 400 424 440 436 486C404 462 372 444 346 412C304 366 270 300 266 240C264 210 268 186 282 176Z';
const BEAK_UPPER = 'M178 130C134 121 72 142 26 214C72 167 122 151 170 149Z';
const BEAK_LOWER = 'M170 149C128 153 82 170 42 217C88 182 132 167 172 162Z';

/** Merops on its perch, looking down its beak, a bee held in it. */
function bird(): string {
  const feathers = Array.from({ length: 7 }, (_, i) => {
    const k = i / 6;
    return wedge([[mix(290, 276, k), mix(200, 260, k)], [mix(362, 306, k), mix(290, 346, k)], [mix(428, 340, k), mix(470, 406, k)]], 4.4);
  }).join('');
  const covert = Array.from({ length: 6 }, (_, i) => `M${276 + i * 9} ${204 + i * 14}q14 4 20 20`).join('');
  const tail = ([[372, 432, 470, 566], [354, 430, 440, 590], [336, 424, 408, 560]] as const).map(([x, y, a, b]) => ribbon(curve([[x, y], [mix(x, a, 0.5) - 6, mix(y, b, 0.5)], [a, b]], 10), (t) => 9 * (1 - t) ** 0.6 + 0.6).outline).join('');
  return (
    block(tail, 7) +
    cut(tail) +
    block(BODY, 12) +
    cut(BODY) +
    scallops('breast', BODY, Array.from({ length: 13 }, (_, j) => [226 + j * 16, 176, 372] as [number, number, number]), 9) +
    // Its throat bare under a black collar, a mask through its eye, its crown lined.
    block('M184 194C206 214 250 212 292 182L296 196C258 230 206 230 185 212Z') +
    block('M158 140C186 128 226 126 292 152C256 168 200 166 160 158Z') +
    stroke('M196 104C216 94 240 94 258 106M190 114C214 102 244 104 266 118M206 96L214 90', 2.6, BLACK) +
    `<circle cx="212" cy="143" r="10.5" fill="${PAPER}"/><circle cx="212" cy="143" r="6.4" fill="${BLACK}"/><circle cx="209.6" cy="140.6" r="1.9" fill="${PAPER}"/>` +
    block(WING, 9) +
    rimmed(WING, 3.4) +
    cut(feathers) +
    stroke(covert, 3) +
    block(BEAK_UPPER, 9) +
    block(BEAK_LOWER, 9) +
    fill(BEAK_LOWER, PAPER) +
    placed(worker(true), [62, 184], 62, 1.5) +
    fill(BEAK_UPPER, PAPER) +
    stroke('M172 149C126 151 78 168 34 213', 3, BLACK)
  );
}

/** The branch it has, across the plate from the right. */
const branch = (): string => {
  const line = curve([[500, 408], [400, 432], [300, 424], [200, 444], [120, 432]], 14);
  const r = ribbon(line, (t) => mix(24, 3, t ** 1.6));
  const rnd = numbers(8);
  const grain = Array.from({ length: 16 }, () => { const [a, c] = [rnd(0, 0.86) * r.length, rnd(-0.66, 0.66)]; return wedge([r.at(a, c), r.at(a + 24, c), r.at(Math.min(r.length, a + rnd(38, 70)), c * 0.8)], 1.9); }).join('');
  return block(r.outline, 9) + rimmed(r.outline, 3) + cut(grain);
};

const claws = (): string => stroke('M292 424V414M306 424V412M322 426V414', 14, BLACK) + stroke('M290 432V418Q296 408 304 418V432M306 432V416Q312 406 320 418V432', 5);

function meropsBefore(): string {
  const eye: Point = [212, 143];
  const leaves = ([[128, 436, -96, 0.95], [168, 452, 156, 0.86], [236, 446, 190, 0.9], [404, 446, 164, 1], [452, 414, 40, 0.95], [396, 414, 12, 0.8], [180, 432, -20, 0.8]] as const).map(([x, y, turn, s]) => placed(leaf(), [x, y], turn, s)).join('');
  // Wings, all that comes down of the others.
  const down = ([[106, 262, 20], [148, 318, -40], [72, 336, 70], [120, 380, 10], [38, 292, -20]] as const).map(([x, y, turn]) => placed(cut('M0 0C4 -14 14 -22 22 -18C22 -8 12 0 0 0Z') + stroke('M2 -2L17 -14', 1.4, BLACK), [x, y], turn, 1.05)).join('');
  return plate(
    cut(rays(eye, 44, [150, 158], [560, 380], [9.0, 5.1])) +
      block('M112 60C180 20 300 30 330 130C420 220 470 420 480 520H330C240 470 170 420 150 300C146 260 60 260 20 220C10 160 60 90 112 60Z') +
      block('M120 462H490V620H120Z') +
      leaves +
      bird() +
      branch() +
      claws() +
      down +
      snake(curve([[262, 640], [222, 594], [160, 610], [104, 600], [72, 566], [76, 534], [90, 514]]), { widest: 16, neck: 12, step: 14, rim: 7, head: 1.16, turn: -48, crowned: 0.6, skin: 0.86 }),
  );
}

/** Freed: it lies where it fell, comb and honey between its ribs and a meadow coming up through it, and the snake looks at the sky. */
function meropsAfter(): string {
  const rnd = numbers(64);
  const spine = curve([[128, 508], [180, 524], [250, 528], [320, 520], [380, 500]], 16);
  const back = ribbon(spine, () => 6);
  let ribs = '';
  for (let i = 0; i < 7; i++) {
    const at = back.at(back.length * (0.1 + i * 0.125), 0);
    const tall = 128 * Math.sin(Math.PI * (0.22 + i * 0.09));
    ribs += ribbon(curve([at, [at[0] - 24, at[1] - tall * 0.5], [at[0] - 6, at[1] - tall * 0.92], [at[0] + 26, at[1] - tall]], 10), (t) => mix(6, 1.8, t)).outline;
  }
  let comb = '';
  const honey: Point = [252, 484];
  for (const at of [honey, ...hexagon(honey, 21 * Math.sqrt(3), 0)]) comb += block(path(hexagon(at, 21)), 7) + cut(path(hexagon(at, 19.6))) + fill(path(hexagon(at, 15)), BLACK);
  const SKULL = 'M136 506C124 478 90 470 72 486C60 496 58 508 64 516C82 530 118 530 136 506Z';
  const beak = 'M70 484C40 476 16 484 -8 508C20 498 44 500 64 508ZM66 514C44 508 24 514 4 530C30 524 50 526 70 522Z';
  const fallen = Array.from({ length: 8 }, (_, i) => wedge([[356 - i * 3, 508], [410 + i * 4, 500 + i * 7], [500, 478 + i * 15]], 5)).join('');
  const grass = Array.from({ length: 60 }, () => { const x = rnd(-6, 486); const h = rnd(14, 40); return wedge([[x, 566], [x + rnd(-3, 3), 566 - h * 0.6], [x + rnd(-10, 10), 566 - h]], 2.6); }).join('');
  const bees = ([[126, 96, -30], [330, 70, -150], [70, 196, 14], [404, 236, 200], [212, 40, -80]] as const).map(([x, y, turn]) => placed(worker(), [x, y], turn, 0.72)).join('');
  const sun: Point = [240, 170];
  return plate(
    cut(rays(sun, 40, [128, 134], [520, 330], [6.9, 3.9])) +
      block('M-10 540C60 470 80 460 120 450C180 400 330 400 380 470C420 480 460 470 490 460V620H-10Z', 4) +
      block(fallen, 6) + cut(fallen) +
      bloom([[204, 520], [196, 420], [172, 330], [184, 250]], 44, 12) +
      bloom([[284, 520], [290, 440], [296, 372], [286, 306]], 34, 9) +
      bloom([[246, 470], [242, 360], [254, 250], [240, 150]], 58, 14) +
      block(ribs, 7) + cut(ribs) +
      comb + fill(path(hexagon(honey, 15.4)), HONEY) +
      block(back.outline, 6) + cut(back.outline) +
      block(SKULL + beak, 8) + cut(SKULL + beak) + `<circle cx="98" cy="496" r="11" fill="${BLACK}"/>` + stroke('M120 484C126 494 126 504 122 514', 2.4, BLACK) +
      bees +
      block(grass, 3) + cut(grass) +
      shed(curve([[-10, 588], [70, 572], [150, 592], [230, 576]]), 13) +
      placed(snake(curve([[360, 650], [282, 588], [190, 604], [88, 584], [46, 524], [72, 462], [66, 402], [84, 366]]), { widest: 22, neck: 16.5, step: 17, rim: 8, head: 1.62, turn: -46, crowned: 0.6, skin: 0.9 }), [452, 0], 0, [-1, 1]),
  );
}

export const MEROPS = { 'merops-before': meropsBefore, 'merops-after': meropsAfter };
