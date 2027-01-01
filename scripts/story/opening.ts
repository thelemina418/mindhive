/** The Opening's three plates (ADR 0042): the Oak as it stands now, Hekate come out of it, and the snake crowned. Each is a few large flat shapes, with fine cuts on one thing alone. */
import { flying, snake } from './figures';
import { leaf } from './growing';
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, mix, PAPER, path, placed, plate, rays, ribbon, stroke, wedge, within, type Point } from './line';

/** One limb of the Oak, from `line`'s first point to its last, `from` to `to` half its width. */
const limb = (line: readonly Point[], from: number, to: number): string => ribbon(curve(line, 14), (t) => mix(from, to, t)).outline;

/** The Oak's own shape against the moon: a great trunk, and limbs few and heavy, bare at their ends. */
function oak(): string {
  const trunk = path(curve([[120, 520], [176, 490], [196, 420], [192, 340], [200, 262], [240, 240], [282, 262], [290, 340], [286, 420], [306, 490], [366, 520]], 14));
  const limbs: readonly [readonly Point[], number, number][] = [
    [[[222, 300], [190, 236], [140, 210], [92, 168]], 24, 9],
    [[[140, 212], [96, 214], [52, 196]], 10, 3],
    [[[96, 172], [84, 128], [96, 92]], 8, 2],
    [[[94, 170], [58, 152], [40, 120]], 7, 2],
    [[[226, 280], [214, 200], [180, 146], [176, 84]], 22, 6],
    [[[182, 150], [146, 128], [134, 96]], 8, 2],
    [[[177, 96], [160, 66], [162, 40]], 5, 2],
    [[[177, 92], [196, 62], [192, 38]], 5, 2],
    [[[246, 280], [262, 196], [250, 130], [268, 62]], 20, 4],
    [[[254, 140], [226, 104], [228, 70]], 8, 2],
    [[[262, 200], [306, 160], [318, 104]], 13, 3],
    [[[314, 128], [342, 104], [346, 74]], 5, 2],
    [[[262, 296], [300, 238], [356, 216], [404, 168]], 23, 8],
    [[[354, 216], [396, 222], [436, 202]], 10, 3],
    [[[398, 174], [400, 130], [384, 98]], 8, 2],
    [[[402, 168], [434, 148], [446, 118]], 6, 2],
  ];
  // Each by itself: where two cross, one outline would cut the other out.
  return [trunk, ...limbs.map(([line, a, b]) => limb(line, a, b))].map((d) => block(d, 1)).join('');
}

/** 1. The Oak as it stands, its leaves down and its heart empty, and the snake coming home to it. */
export function theOak(): string {
  const hollow = hexagon([241, 372], 30);
  return plate(
    cut(rays([240, 250], 44, [218, 226], [470, 320], [7.5, 4.5])) +
      `<circle cx="240" cy="250" r="200" fill="${PAPER}"/>` +
      clipped('moonlit', 'M34 250A206 206 0 1 1 446 250V520H34Z', oak()) +
      block(path(hexagon([241, 372], 34))) +
      stroke(path(hollow), 4) +
      cut('M-10 506C90 486 150 500 240 500S400 488 490 508V610H-10Z') +
      ([[66, 540, 62, 0.9], [392, 530, -70, 0.9], [330, 566, 104, 0.8]] as const).map(([x, y, turn, size]) => placed(leaf().replaceAll(PAPER, '#').replaceAll(BLACK, PAPER).replaceAll('#', BLACK), [x, y], turn, size)).join('') +
      snake(curve([[70, 588], [116, 574], [160, 590], [206, 574], [248, 584], [276, 562], [282, 538]]), { widest: 9, neck: 7, step: 11, rim: 0, rows: [0], head: 0.86, turn: -40 }),
  );
}

/** 2. Hekate comes out of the Oak. The light round this bee is cut in rays. */
export function hekateComes(): string {
  const door = path(curve([[176, 512], [196, 400], [188, 290], [202, 170], [252, 84], [318, 56], [384, 88], [428, 176], [438, 290], [426, 400], [446, 512]], 14));
  const grain: readonly (readonly Point[])[] = [
    [[34, -10], [56, 120], [36, 260], [52, 440]],
    [[92, -10], [112, 110], [92, 250]],
    [[150, -10], [158, 70], [136, 180]],
    [[214, -10], [222, 40], [190, 104]],
    [[456, 210], [470, 330], [456, 470]],
    [[420, -10], [436, 50], [462, 130]],
  ];
  return plate(
    cut('M-10 -10H490V610H-10Z') +
      block(grain.map((g) => wedge(g, 6)).join('')) +
      block(door, 3) +
      `<clipPath id="hollow"><path d="${door}"/></clipPath><g clip-path="url(#hollow)">${cut(rays([326, 208], 36, [62, 68], [186, 128], [5.5, 3.6]))}</g>` +
      `<g transform="translate(330 222) scale(-1.2 1.2) rotate(14)">${flying()}</g>` +
      block('M-10 498C100 486 380 484 490 494V610H-10Z') +
      snake(curve([[440, 566], [380, 580], [300, 560], [210, 574], [120, 574], [66, 536], [84, 480], [120, 440], [128, 390], [112, 346], [134, 306]]), { widest: 18, neck: 15.5, step: 16, rim: 7, head: 1.5, turn: -28, as: 'tasting' }),
  );
}

/** 3. The snake crowned, seen from the side: it lies in a ring round its own comb, which has one cell of honey, and Hekate stands on its brow. */
export function crowned(): string {
  const [x, y, r, ring]: readonly [number, number, number, number] = [240, 388, 25, 168];
  let comb = '';
  for (let j = -4; j <= 4; j++)
    for (let i = -5; i <= 5; i++) {
      const at: Point = [x + (i + (Math.abs(j) % 2) / 2) * r * Math.sqrt(3), y + j * r * 1.5];
      const far = Math.hypot(at[0] - x, at[1] - y);
      if (far > 5 && far < 122) comb += stroke(path(hexagon(at, r - 3.2)), Number(mix(5, 1.2, within((far - 40) / 82)).toFixed(1)));
    }
  const body = Array.from({ length: 121 }, (_, i): Point => {
    const a = mix(-Math.PI / 2 + 0.42, Math.PI * 1.5 - 0.1, i / 120);
    return [x + ring * Math.cos(a), y + ring * Math.sin(a)];
  });
  return plate(
    cut(rays([x, y], 48, [206, 214], [480, 330], [7, 4.2], 31)) +
      comb +
      fill(path(hexagon([x, y], r - 1)), HONEY) +
      snake(body, { widest: 23, neck: 19, step: 20, rim: 8, head: 1.8, turn: -5, as: 'asleep', crowned: 0.58 }),
  );
}
