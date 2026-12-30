/** The first plate: a desk at night, and whoever sat at it going out of the window, a bee at a time. */
import { worker } from './creatures';
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, ribbon, rimmed, stroke, wedge, within, type Point } from './line';

/** The desk's edge, and the window over it: an arch, its sill and its head. */
const DESK = 432;
const [SILL, HEAD, MIDDLE, HALF] = [410, 34, 256, 156];
const ARCH = `M${MIDDLE - HALF} ${SILL}V${HEAD + HALF}A${HALF} ${HALF} 0 0 1 ${MIDDLE + HALF} ${HEAD + HALF}V${SILL}Z`;
const MOON: Point = [334, 124];

/** The wall, papered in short upright cuts. */
function wall(): string {
  const rnd = numbers(41);
  let d = '';
  for (let x = 6; x < 480; x += 13)
    for (let y = rnd(-40, 0); y < DESK; ) {
      const to = y + rnd(40, 110);
      d += wedge([[x + rnd(-1, 1), y], [x + rnd(-1.5, 1.5), (y + to) / 2], [x + rnd(-1, 1), to]], 2.2);
      y = to + rnd(8, 20);
    }
  return cut(d);
}

/** The night: the moon, the Oak small and bare before it, a far hill, and the light round it. */
const night = (): string => {
  const [x, y] = MOON;
  const ring = (r: number, count: number, long: number, half: number) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      const at = (k: number): Point => [x + k * Math.cos(a), y + k * Math.sin(a)];
      return wedge([at(r), at(r + long / 2), at(r + long)], half);
    }).join('');
  const limb = (line: readonly Point[], half: number) => ribbon(curve(line, 8), (t) => mix(half, 0.5, t)).outline;
  const small = block(
    limb([[x, y + 60], [x - 1, y + 30], [x + 1, y + 8], [x - 2, y - 22]], 4.4) +
      [[[0, 14], [-12, 4], [-20, -8], [-22, -20]], [[0, 10], [12, 0], [19, -12], [18, -24]], [[-1, -2], [-9, -12], [-10, -25]], [[0, -6], [7, -15], [6, -28]], [[-13, 3], [-24, 0], [-31, -6]], [[13, -1], [24, -2], [31, -9]], [[1, 20], [14, 14], [26, 12]], [[-1, 22], [-14, 17], [-27, 14]]]
        .map((line) => limb(line.map(([a, b]): Point => [x + a!, y + b!]), 2.1))
        .join(''),
  );
  return `<path d="${ARCH}" fill="${BLACK}"/>` + clipped('night', ARCH, `<circle cx="${x}" cy="${y}" r="38" fill="${PAPER}"/>` + cut(ring(50, 30, 26, 2.2) + ring(86, 40, 20, 1.8) + ring(118, 52, 16, 1.5)) + small + rimmed('M80 366C150 350 210 362 270 352C330 344 380 354 430 346V440H80Z', 3.4));
};

/** Who sat there, seen from behind: a head and shoulders of bees, the right side of it already on its way. */
function sitter(): string {
  const rnd = numbers(9);
  const bees: [number, number, number, number][] = [];
  const put = (x: number, y: number, turn: number, size: number, room: number) => {
    if (bees.every(([a, b]) => Math.hypot(a - x, b - y) > room)) bees.push([x, y, turn, size]);
  };
  const [cx, cy] = [190, 268];
  // The head, whole at the left and thinning to the right.
  for (let i = 0; i < 1400; i++) {
    const [x, y] = [rnd(cx - 46, cx + 46), rnd(cy - 56, cy + 56)];
    const inside = ((x - cx) / 44) ** 2 + ((y - cy) / 54) ** 2 < 1;
    if (inside && rnd(0, 1) > within((x - cx - 6) / 60) * 0.98) put(x, y, rnd(-40, 80), rnd(0.33, 0.37), 13.8);
  }
  // The neck and the shoulders.
  for (let i = 0; i < 2600; i++) {
    const [x, y] = [rnd(cx - 104, cx + 104), rnd(cy + 50, cy + 150)];
    const down = y - (cy + 50);
    const wide = down < 26 ? 20 : 20 + 84 * Math.sin((within((down - 26) / 62) * Math.PI) / 2) ** 0.7;
    if (Math.abs(x - cx) < wide && rnd(0, 1) > within((x - cx) / 100) * 0.95) put(x, y, rnd(-40, 80), rnd(0.35, 0.4), 15);
  }
  // The stream: out over the sill, wide and then narrow, toward the moon.
  for (let i = 0; i < 900; i++) {
    const t = rnd(0, 1) ** 0.8;
    const [x, y] = [mix(mix(236, 330, t), mix(330, MOON[0] + 4, t), t), mix(mix(300, 268, t), mix(268, MOON[1] + 66, t), t)];
    const spread = mix(36, 13, t);
    put(x + rnd(-spread, spread), y + rnd(-spread, spread), mix(70, 24, t) + rnd(-22, 22), mix(0.36, 0.15, t), mix(20, 10, t));
  }
  return `<defs><g id="bee">${worker()}</g></defs>` + bees.map(([x, y, turn, size]) => placed('<use href="#bee"/>', [x, y], turn, size)).join('');
}

/** The chair, pushed back, empty. */
const chair = (): string => {
  const POST = 'M0 0C-5 -60 -3 -100 -8 -132C-8 -142 7 -142 8 -132C7 -100 9 -60 9 0Z';
  const rail = (y: number, bow: number) => `M114 ${y}C160 ${y - bow} 232 ${y - bow} 278 ${y}V${y + 22}C232 ${y + 22 - bow} 160 ${y + 22 - bow} 114 ${y + 22}Z`;
  const back = [rail(490, 9), rail(534, 8), rail(578, 7)];
  const posts = [placed(block(POST, 9) + rimmed(POST, 3.4), [110, 612], -3), placed(block(POST, 9) + rimmed(POST, 3.4), [276, 612], 3)];
  return back.map((d) => block(d, 9) + rimmed(d, 3.4)).join('') + posts.join('');
};

/** The lamp, its shade a cell of honey, and its light on the desk. */
const lamp = (): string => {
  const [x, y]: Point = [404, 330];
  const glass = path(hexagon([x, y], 36));
  const FOOT = `M${x - 30} ${DESK + 30}C${x - 26} ${DESK + 18} ${x - 8} ${DESK + 18} ${x - 5} ${DESK + 8}V${y + 34}H${x + 5}V${DESK + 8}C${x + 8} ${DESK + 18} ${x + 26} ${DESK + 18} ${x + 30} ${DESK + 30}Z`;
  return block(FOOT, 9) + cut(FOOT) + block(glass, 14) + `<path d="${glass}" fill="${HONEY}" stroke="${PAPER}" stroke-width="4"/>` + `<path d="M${x} ${y - 16}C${x + 10} ${y - 2} ${x + 9} ${y + 13} ${x} ${y + 13}C${x - 9} ${y + 13} ${x - 10} ${y - 2} ${x} ${y - 16}Z" fill="${PAPER}" stroke="${BLACK}" stroke-width="3"/>` + stroke(`M${x} ${y + 14}V${y + 28}`, 4, BLACK) + block(`M${x - 14} ${y - 36}H${x + 14}V${y - 46}H${x - 14}Z`, 8) + cut(`M${x - 14} ${y - 36}H${x + 14}V${y - 46}H${x - 14}Z`);
};

/** A book open at the one line written in it, a pen beside it, and a flask nobody has looked at for a while. */
const work = (): string => {
  const PAGES = 'M150 476L196 446C214 440 232 444 244 452C258 444 278 440 296 446L338 476C316 468 266 466 246 482C224 466 174 468 150 476Z';
  const FLASK = 'M46 366H66V396C66 404 92 424 92 444C92 462 76 470 56 470C36 470 20 462 20 444C20 424 46 404 46 396Z';
  return block(PAGES, 10) + cut(PAGES) + stroke('M246 480L244 454', 2.6, BLACK) + stroke('M188 462C202 457 216 457 230 461', 2.8, BLACK) + block(FLASK, 9) + rimmed(FLASK, 3.6) + cut('M28 444C40 438 72 450 84 443C85 456 74 463 56 463C38 463 27 456 28 444Z') + stroke('M42 366H70', 6) + stroke('M322 448L370 470', 9, BLACK) + stroke('M322 448L370 470', 4);
};

/** Its top: long cuts, lit nearest the lamp. */
function desk(): string {
  const rnd = numbers(17);
  let d = '';
  for (let y = DESK + 12; y < 612; y += 11)
    for (let x = rnd(-60, 0); x < 490; ) {
      const to = x + rnd(50, 150);
      d += wedge([[x, y + rnd(-1, 1)], [(x + to) / 2, y + rnd(-2, 2)], [to, y + rnd(-1, 1)]], mix(1.3, 3.4, within((x + to) / 2 / 400)));
      x = to + rnd(8, 26);
    }
  return fill(`M-10 ${DESK}H490V620H-10Z`, BLACK) + cut(d) + stroke(`M-10 ${DESK}H490`, 4);
}

export function theDesk(): string {
  return plate(
    wall() +
      `<path d="${ARCH}" fill="${BLACK}" stroke="${BLACK}" stroke-width="26"/>` +
      night() +
      `<path d="${ARCH}" fill="none" stroke="${PAPER}" stroke-width="7"/>` +
      block(`M${MIDDLE - HALF - 22} ${SILL}H${MIDDLE + HALF + 22}V${SILL + 14}H${MIDDLE - HALF - 22}Z`, 8) + cut(`M${MIDDLE - HALF - 22} ${SILL}H${MIDDLE + HALF + 22}V${SILL + 14}H${MIDDLE - HALF - 22}Z`) +
      // The left leaf is shut, and the right stands open.
      stroke(`M${MIDDLE} ${HEAD}V${SILL}M${MIDDLE - HALF} ${HEAD + HALF}H${MIDDLE}`, 5) +
      desk() + work() + lamp() + sitter() + chair(),
  );
}
export const DESK_PLATE = { 'the-desk': theDesk };
