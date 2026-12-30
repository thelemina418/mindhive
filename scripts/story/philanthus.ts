/** Philanthus (#347): the beewolf, a wasp named for the flowers it drinks at. It stings a bee still without killing it, and carries it down a burrow to its young. Before it is freed and after. */
import { worker } from './creatures';
import { shed, snake } from './figures';
import { bloom, both } from './growing';
import { BLACK, block, clipped, curve, cut, mix, numbers, PAPER, path, placed, plate, rays, ribbon, rimmed, stroke, wedge, type Point } from './line';

const FACE = 'M0 -82C52 -84 100 -60 104 -14C104 22 66 50 40 78C28 92 12 98 0 98C-12 98 -28 92 -40 78C-66 50 -104 22 -104 -14C-100 -60 -52 -84 0 -82Z';
const EYE = 'M58 -66C92 -58 106 -24 92 8C84 26 68 34 60 26C46 10 38 -44 58 -66Z';
/** The pale mark on its brow, which is a crown's shape. */
const CROWN = 'M-40 -2C-44 -26 -46 -40 -42 -58C-32 -50 -26 -42 -20 -32C-14 -46 -8 -60 0 -72C8 -60 14 -46 20 -32C26 -42 32 -50 42 -58C46 -40 44 -26 40 -2C20 -10 -20 -10 -40 -2Z';
const CHEEKS = 'M0 6C20 6 38 12 46 26C42 48 26 62 14 66C6 60 -6 60 -14 66C-26 62 -42 48 -46 26C-38 12 -20 6 0 6Z';
const FEELER = 'M22 -72C40 -112 78 -140 122 -134C136 -130 142 -120 138 -110';
const WING = 'M44 -10C90 -84 150 -150 226 -196C246 -180 236 -120 206 -72C172 -18 110 30 52 42Z';

/** The wasp, face on, 460 across its wings, with its forelegs down to what it holds. */
function wasp(): string {
  const arm = ribbon(curve([[54, 74], [118, 98], [128, 152], [72, 178], [42, 172]], 12), (t) => mix(10, 4.4, t));
  const BODY = 'M0 40C64 40 96 74 92 122C84 164 40 188 0 194C-40 188 -84 164 -92 122C-96 74 -64 40 0 40Z';
  const facets = clipped('facets', EYE, stroke(Array.from({ length: 9 }, (_, i) => `M36 ${-70 + i * 13}q34 -14 74 4`).join(''), 1.8, BLACK));
  return (
    both(block(WING, 10) + rimmed(WING, 4) + stroke('M52 16C104 -50 160 -124 224 -184M66 20C124 -20 180 -80 222 -146M96 -34L118 -8M132 -78L160 -44M170 -126L200 -98', 2.4)) +
    block(BODY, 10) +
    rimmed(BODY, 4) +
    clipped('stripes', BODY, cut([98, 130, 160].map((y) => `M-110 ${y - 8}Q0 ${y + 14} 110 ${y - 8}V${y + 6}Q0 ${y + 30} -110 ${y + 6}Z`).join(''))) +
    both(block(arm.outline, 10) + rimmed(arm.outline, 3.6) + cut([[[88, 88], [106, 100], [114, 118]], [[116, 134], [106, 154], [88, 164]]].map((l) => wedge(l as unknown as Point[], 2.4)).join(''))) +
    both(stroke(FEELER, 21, BLACK) + stroke(FEELER, 11) + stroke('M58 -122l10 12M76 -134l6 14M96 -140l3 15M116 -141l-1 15', 2.4, BLACK)) +
    block(FACE, 12) +
    rimmed(FACE, 4) +
    cut(CROWN + CHEEKS) +
    both(cut(EYE) + facets) +
    both(block('M4 68C30 60 44 66 40 82C32 100 12 108 0 104C10 96 14 84 4 68Z', 6) + cut('M4 68C30 60 44 66 40 82C32 100 12 108 0 104C10 96 14 84 4 68Z')) +
    stroke('M-24 32Q0 44 24 32', 2.6, BLACK)
  );
}

/** Its young, curled where it was laid. */
const larva = (): string => {
  const r = ribbon(curve([[-16, 8], [-14, -10], [4, -14], [16, -2], [10, 12]], 10), (t) => mix(9, 5, t));
  return block(r.outline, 5) + cut(r.outline) + stroke([0.18, 0.34, 0.5, 0.66, 0.82].map((k) => path([r.at(r.length * k, -0.9), r.at(r.length * k, 0.9)], true)).join(''), 1.7, BLACK);
};

/** Ground, cut in short strokes. */
function earth(seed: number, top: (x: number) => number): string {
  const rnd = numbers(seed);
  return cut(Array.from({ length: 560 }, () => {
    const at: Point = [rnd(-6, 486), rnd(400, 606)];
    const turn = rnd(-0.5, 0.5);
    const long = rnd(7, 17);
    return at[1] < top(at[0]) + 8 ? '' : wedge([at, [at[0] + long * 0.5, at[1] + turn * 4], [at[0] + long, at[1] + turn * 9]], 1.7);
  }).join(''));
}

/** Down its burrow: the way in, and the rooms off it. */
const ROOMS = [[108, 500], [372, 486], [118, 574], [366, 566]] as const;
const SHAFT = curve([[240, 424], [246, 480], [234, 540], [242, 620]], 12);

/** Taken: Philanthus over its door with one more in its arms, as gently as anything is held. */
function philanthusBefore(): string {
  const shaft = ribbon(SHAFT, (t) => mix(24, 17, t)).outline;
  const ways = ROOMS.map(([x, y]) => ribbon(curve([[240, y - 18], [(240 + x) / 2, y - 8], [x, y]], 8), () => 11).outline);
  const room = ([x, y]: Point, more: number): string => `M${x - 62 - more} ${y}C${x - 58} ${y - 36 - more} ${x + 58} ${y - 36 - more} ${x + 62 + more} ${y}C${x + 58} ${y + 34 + more} ${x - 58} ${y + 34 + more} ${x - 62 - more} ${y}Z`;
  const inside = ROOMS.map(([x, y], i) => placed(worker(), [x - 25, y - 2], -90 + (i % 2) * 14 - 7, 0.84) + placed(worker(), [x + 8, y - 1], -90 - (i % 2) * 10 + 5, 0.84) + placed(larva(), [x + 42, y + 2], i * 30, 0.8)).join('');
  const top = (x: number): number => 424 + 5 * Math.sin(x / 38) - 10 * Math.exp(-(((x - 240) / 60) ** 2));
  const rnd = numbers(5);
  const ground = Array.from({ length: 62 }, (_, i): Point => [i * 8 - 4, top(i * 8 - 4) + rnd(-1.6, 1.6)]);
  const burrow = [shaft, ...ways, ...ROOMS.map((r) => room(r, 0))];
  const dug = (width: number, colour: string) => burrow.map((d) => `<path d="${d}" fill="${colour}" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>`).join('');
  return plate(
    cut(rays([240, 176], 68, [170, 178], [520, 330], [5, 3])) +
      block(path([...ground, [490, 620], [-10, 620]]), 8) +
      stroke(path(ground, true), 3.4) +
      earth(23, top) +
      dug(18, BLACK) +
      dug(8, PAPER) +
      dug(0, BLACK) +
      inside +
      placed(wasp(), [240, 188], 0, 1.02) +
      // The bee in its arms, stung still, with all it was bringing home.
      placed(worker(true), [240, 374], 4, 2.3) +
      placed(both(stroke('M66 172L40 168M70 180L46 184', 12, BLACK) + stroke('M66 172L40 168M70 180L46 184', 5)), [240, 188], 0, 1.02) +
      snake(curve([[-30, 470], [10, 446], [54, 438], [66, 404], [48, 372], [62, 338]]), { widest: 15, neck: 11.5, step: 13, rim: 6, head: 1.12, turn: -24, crowned: 0.6, skin: 'white' }),
  );
}

/** The wasp from the side, small, its head down in a flower. */
const drinker = (): string => {
  const TAIL = 'M-6 -4C-24 -20 -54 -18 -72 0C-54 10 -24 10 -6 4Z';
  return (
    stroke('M4 6L-4 26M12 8L14 28M18 6L30 24', 7, BLACK) +
    stroke('M4 6L-4 26M12 8L14 28M18 6L30 24', 2.6) +
    block('M8 -8C-4 -34 -30 -52 -58 -52C-54 -32 -26 -10 4 -4Z', 7) +
    cut('M8 -8C-4 -34 -30 -52 -58 -52C-54 -32 -26 -10 4 -4Z') +
    stroke('M2 -10L-46 -46M-6 -12L-34 -26', 1.6, BLACK) +
    block(TAIL, 7) +
    cut(TAIL) +
    stroke('M-22 -14Q-16 -2 -22 9M-36 -15Q-30 -2 -36 9M-50 -12Q-44 -1 -50 7', 5, BLACK) +
    rimmed('M-6 -8C2 -16 20 -14 24 -4C24 8 4 12 -6 6Z', 3) +
    rimmed('M24 -10C36 -12 44 -2 42 8C38 18 26 16 22 6Z', 3) +
    stroke('M34 -10C44 -22 56 -22 60 -14M40 -4C52 -12 62 -8 64 0', 3.4)
  );
};

/** Freed: every one of them up out of the ground, the snake drawn back to strike on its own account, and Philanthus at a flower, which is all its name ever said. */
function philanthusAfter(): string {
  const doors = [86, 214, 330] as const;
  const top = (x: number): number => 516 + 4 * Math.sin(x / 31) - doors.reduce((h, d) => h + 13 * Math.exp(-(((x - d) / 34) ** 2)), 0);
  const ground = Array.from({ length: 124 }, (_, i): Point => [i * 4 - 4, top(i * 4 - 4)]);
  const holes = doors.map((x) => `M${x - 24} ${top(x) + 5}a24 9 0 1 0 48 0a24 9 0 1 0 -48 0Z`).join('');
  const rising = ([[86, 494, -92, 1.15], [70, 436, -104, 1.1], [48, 378, -112, 1], [92, 330, -78, 0.95], [40, 276, -98, 0.9], [84, 222, -70, 0.82], [40, 160, -84, 0.76], [80, 106, -58, 0.68], [58, 56, -50, 0.62], [330, 494, -98, 1.1], [446, 344, -70, 0.88], [420, 60, -30, 0.62], [446, 128, -76, 0.7], [444, 222, -84, 0.74]] as const).map(([x, y, turn, s]) => placed(worker(), [x, y], turn, s)).join('');
  return plate(
    cut(rays([236, 214], 64, [150, 158], [540, 340], [6, 3.2])) +
      block(path([...ground, [490, 620], [-10, 620]]), 8) +
      stroke(path(ground, true), 3.4) +
      earth(71, top) +
      block(holes, 10) +
      rimmed(holes, 3) +
      rising +
      clipped('up', `M-60 -200H540V${top(214) + 5}H238a24 9 0 0 1 -48 0H-60Z`, snake(curve([[214, 730], [213, 620], [215, 536], [244, 474], [273, 416], [258, 356], [206, 316], [168, 270], [182, 222], [232, 206]]), { widest: 30, neck: 24, step: 20, rim: 8, head: 2.5, turn: -4, as: 'striking', crowned: 0.58, skin: 'white' })) +
      bloom([[420, 620], [424, 580], [412, 530], [412, 492]], 44, 12) +
      placed(drinker(), [380, 448], 26, 0.98) +
      shed(curve([[-10, 590], [80, 574], [170, 592], [260, 576], [330, 592]]), 12),
  );
}

export const PHILANTHUS = { 'philanthus-before': philanthusBefore, 'philanthus-after': philanthusAfter };
