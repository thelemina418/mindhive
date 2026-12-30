/** Acherontia (#347): the death's-head moth, which smells as the hive does and is let by (Moritz and others, 1991). One scene, the hive's own door, before it is freed and after. */
import { worker } from './creatures';
import { flying, shed, snake } from './figures';
import { both } from './growing';
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, numbers, path, placed, plate, rays, rimmed, stroke, wedge, within, type Point } from './line';

/** The skull it wears, 80 across. */
const skull = (): string => {
  const BONE = 'M0 -46C32 -46 46 -24 43 0C41 14 32 18 28 25L25 46C14 53 -14 53 -25 46L-28 25C-32 18 -41 14 -43 0C-46 -24 -32 -46 0 -46Z';
  return block(BONE, 9) + cut(BONE) + both(fill('M7 0C10 -12 29 -14 33 -2C34 11 24 16 14 14C8 12 5 7 7 0Z', BLACK) + stroke('M9 33V47M18 32V45M37 -20C40 -10 39 2 36 8', 2.6, BLACK)) + fill('M0 14L7 27H-7Z', BLACK) + stroke('M0 33V49M-25 39Q0 45 25 39', 2.6, BLACK);
};

const FORE = 'M12 -62C54 -116 140 -152 210 -150C212 -122 176 -62 122 -28C82 -6 40 -4 16 -12Z';
const HIND = 'M14 -14C62 -10 118 -18 138 4C140 38 104 66 64 66C38 64 18 44 12 20Z';
const TAIL = 'M0 8C32 8 42 34 37 66C32 98 14 126 0 138C-14 126 -32 98 -37 66C-42 34 -32 8 0 8Z';

/** Its wings, dark ones over banded ones. */
const cloak = (): string =>
  both(
    block(HIND, 10) +
      cut(HIND) +
      stroke('M22 34C52 46 96 34 122 8M36 52C70 58 112 44 132 18', 7, BLACK) +
      stroke('M20 -8L96 58M18 -10L126 34', 2, BLACK) +
      block(FORE, 10) +
      rimmed(FORE, 4) +
      cut([[[40, -84], [58, -60], [52, -20]], [[76, -110], [98, -76], [84, -20]], [[88, -114], [110, -80], [98, -24]], [[128, -132], [146, -98], [128, -42]], [[142, -136], [160, -106], [146, -58]], [[176, -144], [186, -124], [178, -98]]].map((l) => wedge(l as unknown as Point[], 4.6)).join('')) +
      cut(path(hexagon([74, -62], 7)) + path(hexagon([116, -66], 4)) + path(hexagon([30, -40], 4))) +
      stroke('M24 -58C80 -106 146 -136 200 -144M24 -22C74 -26 130 -56 186 -120', 1.6),
  );

/** The moth from behind and above, going in with its head up: 420 across. */
const moth = (): string =>
  cloak() +
  block(TAIL, 10) +
  cut(TAIL) +
  clipped('moth', TAIL, [26, 46, 66, 86, 106].map((y) => stroke(`M-46 ${y}Q0 ${y + 12} 46 ${y}`, 8, BLACK)).join('') + stroke('M0 0V140', 9, BLACK)) +
  both(stroke('M10 -98C20 -122 34 -132 48 -134', 15, BLACK) + stroke('M10 -98C20 -122 34 -132 48 -134', 7)) +
  rimmed('M0 -112C18 -112 26 -100 24 -88C20 -78 -20 -78 -24 -88C-26 -100 -18 -112 0 -112Z', 4) +
  both(cut('M12 -108C24 -104 26 -92 20 -84C14 -90 10 -100 12 -108Z')) +
  rimmed('M0 -88C44 -88 62 -56 56 -22C52 10 28 26 0 26C-28 26 -52 10 -56 -22C-62 -56 -44 -88 0 -88Z', 4) +
  placed(skull(), [0, -30]);

const CELL: Point = [240, 112];

const edge = (y: number, s: -1 | 1): number => 240 + s * (150 * Math.sin(Math.PI * within(0.14 + (0.6 * (y + 10)) / 500, 0, 0.72)) ** 0.7 + 5 * Math.sin(y / 34 + s));

/** The door of the hive: a split in the trunk, comb on either hand, and at the end of it the honey. */
function theDoor(wide: number): string {
  const rnd = numbers(37);
  const heights = Array.from({ length: 80 }, (_, i) => -10 + i * 8);
  const open = path([...heights.map((y): Point => [edge(y, -1), y]), ...heights.map((y): Point => [edge(y, 1), y]).reverse()]);
  let bark = '';
  for (const s of [-1, 1] as const)
    for (let i = 0; i < 6; i++)
      for (let y = rnd(-60, 0); y < 620; ) {
        const to = y + rnd(60, 180);
        const line: Point[] = [];
        for (let q = y; q <= to; q += 18) line.push([edge(within(q, -10, 620), s) + s * (15 + i * 16 + 3 * Math.sin(q / 24 + i)), q]);
        bark += wedge(line, rnd(2.6, 5.6));
        y = to + rnd(6, 24);
      }
  let comb = '';
  for (let j = 0; j < 22; j++)
    for (let i = -7; i <= 7; i++) {
      const at: Point = [240 + (i + (j % 2) / 2) * 31, j * 27];
      const in_ = Math.min(at[0] - edge(at[1], -1), edge(at[1], 1) - at[0]);
      if (in_ > 14 && Math.abs(at[0] - 240) > wide) comb += path(hexagon(at, 15));
    }
  return cut(bark) + block(open, 10) + rimmed(open, 3) + clipped('hive', open, stroke(comb, 2.4) + cut(rays(CELL, 60, [58, 62], [420, 230], [4.4, 2.6]))) + block(path(hexagon(CELL, 46)), 6) + cut(path(hexagon(CELL, 44))) + fill(path(hexagon(CELL, 37)), BLACK) + fill(path(hexagon(CELL, 32)), HONEY);
}

/** Let in: the guards stand aside for it, and look the other way. */
function acherontiaBefore(): string {
  const guards = ([[142, 92, 206], [130, 144, 192], [126, 198, 180]] as const).map(([x, y, turn]) => placed(worker(), [x, y], turn, 0.98) + placed(worker(), [480 - x, y], 180 - turn, 0.98)).join('');
  return plate(
    theDoor(96) +
      guards +
      placed(moth(), [240, 352], 0, 1.06) +
      snake(curve([[280, 640], [234, 604], [170, 616], [112, 600], [86, 564], [94, 532], [110, 514]]), { widest: 16, neck: 12, step: 14, rim: 7, head: 1.16, turn: -30, crowned: 0.6, skin: 0.76 }),
  );
}

/** Freed: what it wore lies on the floor, the guards look at whoever comes in, and the snake has something to say. */
function acherontiaAfter(): string {
  const guards = ([[134, 74, 18], [118, 130, 6], [122, 188, -10]] as const).map(([x, y, turn]) => placed(worker(), [x, y], turn, 1.05) + placed(worker(), [480 - x, y], 180 - turn, 1.05)).join('');
  return plate(
    theDoor(110) +
      guards +
      placed(cloak() + placed(skull(), [0, -30], 0, 0.98), [356, 528], 14, [0.62, 0.5]) +
      shed(curve([[-10, 590], [60, 572], [130, 588], [200, 570]]), 13) +
      snake(curve([[330, 650], [262, 590], [172, 604], [96, 560], [110, 486], [164, 446], [156, 384], [176, 346]]), { widest: 27, neck: 21, step: 19, rim: 9, head: 2.05, turn: -14, as: 'tasting', skin: 0.84 }) +
      placed(flying(), [388, 344], 4, [-0.95, 0.95]),
  );
}

export const ACHERONTIA = { 'acherontia-before': acherontiaBefore, 'acherontia-after': acherontiaAfter };
