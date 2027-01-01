/** The Oak as its sheet draws it (#534): the trunk, its hollows left dark for the screen to fill, and the snake as far up it as it has climbed, one drawing for each hollow freed. */
import { DOOR, doorway, HOLLOW, PLACES, SPAN } from '../../src/ui/oakPlaces';
import { snake, type Shape } from './figures';
import { leaf } from './growing';
import { BLACK, block, curve, cut, hexagon, mix, numbers, path, placed, rimmed, wedge, within, type Point } from './line';

const [LEFT, TOP, WIDE, HIGH] = SPAN;
const sheet = (drawn: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SPAN.join(' ')}" width="${WIDE}" height="${HIGH}">${drawn}</svg>\n`;
const FOOT = TOP + HIGH;

/** The trunk's grain, long cuts that part round each hollow, and spread at the roots and the crown. */
function grain(): string {
  const rnd = numbers(11);
  const parts = HOLLOW + 5;
  let d = '';
  for (let x = 64; x <= 416; x += 12.5)
    for (let y = rnd(TOP - 60, TOP); y < FOOT; ) {
      const to = y + rnd(70, 190);
      const line: Point[] = [];
      for (let q = y; q <= to; q += 9) {
        const spread = 1 + 0.55 * Math.max(0, (q - 520) / 120) ** 2 + 0.42 * Math.max(0, (80 - q) / 150) ** 2;
        let u = 240 + (x - 240) * 0.86 * spread;
        for (const [cx, cy] of Object.values(PLACES)) {
          const room = parts ** 2 - (q - cy) ** 2;
          const off = u - cx;
          if (room > 0 && Math.abs(off) < 95) u = cx + (Math.sign(off) || 1) * Math.sqrt(off ** 2 + room * (1 - Math.abs(off) / 95));
        }
        // And round the door, as roots do.
        const wide = (DOOR.half + 9) * within((q - DOOR.top + 14) / 46) ** 0.6;
        const off = u - DOOR.x;
        if (wide > 0 && Math.abs(off) < 130) u = DOOR.x + (Math.sign(off) || 1) * (wide + Math.abs(off) * (1 - wide / 130));
        line.push([u, q]);
      }
      d += wedge(line, rnd(2, 4));
      y = to + rnd(6, 20);
    }
  return cut(d);
}

const LEAVES = [[44, 62, -60, 0.95], [26, 126, -100, 0.85], [52, -4, -34, 0.95], [104, -34, -14, 0.85], [436, 62, 60, 0.95], [454, 126, 100, 0.85], [428, -4, 34, 0.95], [376, -34, 14, 0.85]] as const;

export const trunk = (): string =>
  sheet(
    `<path d="M${LEFT} ${TOP}H${LEFT + WIDE}V${FOOT}H${LEFT}Z" fill="${BLACK}"/>` +
      grain() +
      LEAVES.map(([x, y, turn, size]) => placed(leaf(), [x, y], turn, size)).join('') +
      block(Object.values(PLACES).map((p) => path(hexagon(p, HOLLOW, 0))).join(''), 4) +
      block(doorway(8)) +
      rimmed(doorway(), 4),
  );

/** Its way up, between the hollows and never over one, crossing the trunk from side to side; how far along it the snake has come by each stage is where it leaves it. */
const WAY: readonly Point[] = [
  [226, 646], [244, 628], [252, 600], [240, 572], [222, 548], [194, 526], [174, 488], [152, 440], [118, 412], // 0–8: out of the door, and Galleria's left
  [122, 384], [152, 375], [194, 396], [240, 424], [286, 400], [330, 374], [376, 372], [394, 324], [374, 280], // 9–17: under Acherontia, over Galleria, under Merops
  [330, 274], [285, 299], [240, 324], [195, 299], [150, 274], [104, 268], [86, 224], [106, 178], // 18–25: over Merops, under Aethina, over Acherontia
  [150, 174], [195, 199], [240, 224], [285, 199], [330, 174], [376, 168], [394, 124], [374, 80], // 26–33: over Philanthus, over Aethina, over Mellivora
  [330, 74], [285, 99], [240, 124], [195, 99], [150, 74], // 34–38: over Ursus, under Vespa, over Varroa
];

interface Stage {
  /** How many of the way's points it has passed, and the points of its own from there to its head. */
  readonly past: number;
  readonly on: readonly Point[];
  readonly turn: number;
  /** Looks to the left. */
  readonly left?: true;
}
/** For one hollow freed and more, its head held toward the next. */
const STAGES: readonly Stage[] = [
  { past: 6, on: [[172, 494], [160, 462]], turn: -50 },
  { past: 8, on: [[128, 432], [132, 408]], turn: -30 },
  { past: 8, on: [[116, 424], [92, 402], [88, 372]], turn: -52 },
  { past: 15, on: [[372, 374], [392, 350], [394, 320]], turn: -52, left: true },
  { past: 17, on: [[388, 290], [394, 264]], turn: -44, left: true },
  { past: 23, on: [[106, 270], [87, 246], [86, 216]], turn: -52 },
  { past: 31, on: [[372, 176], [392, 196]], turn: 40 },
  { past: 31, on: [[372, 170], [392, 146], [394, 116]], turn: -52, left: true },
  { past: 39, on: [[112, 74], [92, 96]], turn: 36, left: true },
  { past: 39, on: [[114, 64], [104, 32], [132, 10]], turn: 0 },
  { past: 39, on: [[114, 64], [108, 26], [148, 8], [186, 12]], turn: 14 },
  { past: 39, on: [[114, 64], [112, 24], [164, 10], [222, 4]], turn: -4 },
];

/** The snake with `freed` hollows behind it, 1 to 12: black at the Gate, each skin lighter, white from Aethina on, and gold at the top. */
export function climbing(freed: number): string {
  const { past, on, turn, left } = STAGES[freed - 1]!;
  const over = ([x, y]: Point): Point => (left ? [480 - x, y] : [x, y]);
  const skin: Shape['skin'] = freed === 12 ? 'gold' : freed >= 6 ? 'white' : mix(0.5, 0.9, within((freed - 1) / 4));
  const line = curve([...WAY.slice(0, past), ...on].map(over), 14);
  const long = line.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) : 0), 0);
  // Its tail tapers over the same stretch however long it has grown.
  const drawn = snake(line, { full: Math.min(0.6, 330 / long), widest: 11, neck: 9.5, step: 12, rim: 4, head: 1.05, turn, crowned: 0.4, skin });
  return sheet(left ? `<g transform="matrix(-1 0 0 1 480 0)">${drawn}</g>` : drawn);
}

export const OAK: Readonly<Record<string, () => string>> = { oak: trunk, ...Object.fromEntries(STAGES.map((_, i) => [`oak-${i + 1}`, () => climbing(i + 1)])) };
