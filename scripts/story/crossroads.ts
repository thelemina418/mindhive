/** The crossroads: Hekate's own hall under the Oak, where every world has a door and whoever comes in by one is at home. */
import { beetle, hare, hedgehog, hound, mouse, owl, toad } from './creatures';
import { hekate, snake, wings } from './figures';
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, rays, ribbon, rimmed, stroke, wedge, type Point } from './line';

const HEARTH: Point = [240, 444];

/** What is through each door, in a room 60 wide and 100 high, its sill at the origin. */
const WORLDS: readonly string[] = [
  // The sea, under a moon.
  cut('M8 -84A20 20 0 1 0 22 -52A17 17 0 0 1 8 -84Z') + stroke('M-30 -34q8 -7 15 0t15 0t15 0t15 0M-34 -22q8 -7 15 0t15 0t15 0t15 0M-30 -10q8 -7 15 0t15 0t15 0t15 0', 3),
  // Mountains, and the sun coming up.
  cut('M0 -62m-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0Z' + rays([0, -62], 18, [19, 19], [34, 28], [1.8, 1.4])) + block('M-34 0L-12 -48L2 -22L14 -40L34 0Z', 6) + cut('M-12 -48L-24 -22L-15 -27L-9 -19L-3 -30ZM14 -40L5 -22L13 -27L20 -21L23 -24Z') + stroke('M-34 0L-12 -48L2 -22L14 -40L34 0', 3),
  // Night, and all its stars.
  cut(([[-14, -78, 7], [12, -88, 4], [16, -60, 8], [-6, -54, 4], [-18, -36, 5], [6, -34, 6], [18, -18, 4], [-8, -14, 7]] as const).map(([x, y, r]) => `M${x} ${y - r}L${x + r * 0.24} ${y - r * 0.24}L${x + r} ${y}L${x + r * 0.24} ${y + r * 0.24}L${x} ${y + r}L${x - r * 0.24} ${y + r * 0.24}L${x - r} ${y}L${x - r * 0.24} ${y - r * 0.24}Z`).join('')),
  // A meadow.
  stroke('M-14 0C-14 -24 -18 -34 -14 -50M4 0C6 -30 0 -44 6 -66M19 0C18 -14 20 -24 17 -36', 3) + cut(([[-14, -52, 12], [6, -68, 14], [17, -38, 10]] as const).map(([x, y, r]) => rays([x, y], 14, [r * 0.42, r * 0.42], [r, r], [2.4, 2.4])).join('')) + cut('M-14 -20C-24 -22 -26 -30 -26 -34C-18 -34 -14 -28 -14 -20ZM5 -28C14 -30 18 -38 18 -44C10 -42 5 -36 5 -28Z'),
  // A wood in the snow.
  cut('M-12 -72L-2 -48H-7L3 -26H-4L6 -6H-30L-20 -26H-27L-17 -48H-22ZM16 -52L23 -34H20L28 -16H25L30 -4H4L10 -16H7L13 -34H10Z') + `<g fill="${PAPER}">${([[-24, -84], [4, -86], [18, -72], [24, -60], [-2, -78], [-26, -62], [8, -62]] as const).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2"/>`).join('')}</g>`,
  // Under the ground: seeds, and roots coming down.
  cut([[[-20, -100], [-16, -76], [-22, -52], [-16, -30]], [[-4, -100], [0, -70], [-6, -44], [2, -16]], [[12, -100], [10, -78], [18, -56], [12, -38]], [[0, -66], [10, -54], [10, -40]]].map((l) => ribbon(curve(l as unknown as Point[], 8), (t) => mix(3.6, 0.8, t)).outline).join('')) + cut('M-20 -8C-20 -16 -10 -16 -10 -8C-10 -2 -20 -2 -20 -8ZM16 -14C16 -22 25 -22 25 -14C25 -8 16 -8 16 -14Z'),
];

/** A door in the roots, onto one of them. */
function door(id: number, [x, y]: Point, s: number): string {
  const arch = (g: number) => `M${-30 - g} ${g / 2}V-62C${-30 - g} ${-88 - g} -12 ${-100 - g} 0 ${-108 - g}C12 ${-100 - g} ${30 + g} ${-88 - g} ${30 + g} -62V${g / 2}Z`;
  return placed(block(arch(13), 6) + cut(arch(9)) + fill(arch(5), BLACK) + clipped(`door${id}`, arch(0), WORLDS[id]!) + stroke(arch(0), 2.4), [x, y], 0, s);
}

/** The Oak's roots, come down round the hall like the ribs of a roof. */
function roots(): string {
  const rnd = numbers(23);
  let d = '';
  for (const s of [-1, 1] as const)
    for (const [from, foot, half] of [[20, 214, 15], [66, 272, 17], [118, 330, 18]] as const) {
      const line = curve([[240 + s * from * 0.7, -20], [240 + s * from * 1.5, 40], [240 + s * (from + 92), 118], [240 + s * foot, 330]], 14);
      const r = ribbon(line, (t) => half * (1 - 0.35 * t));
      d += block(r.outline, 7) + `<path d="${r.outline}" fill="none" stroke="${PAPER}" stroke-width="2.4"/>`;
      let grain = '';
      for (let i = 0; i < 9; i++) {
        const [a, across] = [rnd(0.02, 0.8) * r.length, rnd(-0.6, 0.6)];
        grain += wedge([r.at(a, across), r.at(a + 26, across + 0.08), r.at(Math.min(r.length, a + rnd(40, 80)), across)], 1.8);
      }
      d += cut(grain);
    }
  return d;
}

/** The floor, laid in cells and seen from low, lit from the hearth. */
function floor(y: number): string {
  let d = '';
  for (let row = 0; row < 8; row++)
    for (let c = -8; c <= 8; c++) {
      const cell = hexagon([(c + (row % 2) / 2) * Math.sqrt(3), row * 1.5], 0.92).map(([x, z]): Point => [240 + x * (21 + z * 2.6), y + (z + 1) * 7.4 + z * z * 0.62]);
      if (cell.every((p) => p[1] > y)) d += path(cell);
    }
  return stroke(d, 1.8);
}

export function theCrossroads(): string {
  const [hx, hy] = HEARTH;
  const facing = (drawn: string, at: Point, s: number, left = false) => placed(drawn, at, 0, left ? [-s, s] : s);
  const lit = (r: number) => path(hexagon(HEARTH, r).map(([x, y]) => [x, hy + (y - hy) * 0.86]));
  return plate(
    roots() +
      ([[38, 384, 0.86], [109, 374, 0.82], [177, 367, 0.76], [303, 367, 0.76], [371, 374, 0.82], [442, 384, 0.86]] as const).map(([x, y, s], i) => door(i, [x, y], s)).join('') +
      floor(392) +
      placed(placed(wings() + hekate('hall'), [-240, -200]), [240, 158], 0, 1.03) +
      `<ellipse cx="${hx}" cy="${hy + 10}" rx="112" ry="70" fill="${BLACK}"/>` +
      cut(rays([hx, hy], 44, [58, 62], [104, 84], [3.4, 2.2])) +
      block(lit(52), 8) + cut(lit(52)) + fill(lit(45), BLACK) + fill(lit(39), HONEY) +
      facing(owl(), [371, 277], 0.54) +
      facing(hound(), [80, 510], 0.98) +
      facing(hare(), [404, 506], 0.92, true) +
      facing(mouse(), [172, 422], 0.78) +
      facing(toad(), [118, 574], 0.92) +
      facing(hedgehog(), [390, 574], 0.94, true) +
      placed(beetle(), [40, 552], 38, 0.66) +
      snake(curve([[196, 660], [176, 604], [226, 582], [288, 596], [300, 562], [264, 552], [240, 534]]), { widest: 16, neck: 11.5, step: 13, rim: 7, head: 1.08, turn: -90, as: 'above', skin: 0.56 }),
  );
}
