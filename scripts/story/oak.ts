/** The Oak as its sheet draws it (#534): the trunk, its hollows left dark for the screen to fill, and the snake as far up it as it has climbed, one drawing for each hollow freed. */
import { doorway, HOLLOW, PLACES, SPAN } from '../../src/ui/oakPlaces';
import { snake, type Shape } from './figures';
import { leaf } from './growing';
import { BLACK, block, curve, cut, hexagon, mix, path, placed, wedge, within, type Point } from './line';

const [LEFT, TOP, WIDE, HIGH] = SPAN;
const sheet = (drawn: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SPAN.join(' ')}" width="${WIDE}" height="${HIGH}">${drawn}</svg>\n`;
const FOOT = TOP + HIGH;

/** The trunk's edge at a height: a little waist, wide where it roots and where it forks. */
const edge = (y: number): number => 168 + 7 * Math.sin(y / 74) + 120 * within((y - 520) / 150) ** 1.7 + 90 * within((40 - y) / 130) ** 1.6;
/** Its grain, a few long cuts, where no hollow stands. */
const GRAIN: readonly (readonly Point[])[] = [
  [[88, 372], [94, 470], [72, 560], [22, 640]],
  [[132, 470], [140, 540], [112, 610], [76, 668]],
  [[178, 520], [180, 580], [158, 668]],
  [[98, 20], [84, 64], [90, 104]],
  [[240, -96], [234, -50], [242, 6]],
  [[170, -96], [178, -30], [164, 44]],
];
const LEAVES = [[40, 96, -96, 1], [30, 168, -120, 0.9], [30, 20, -60, 1]] as const;
const flipped = (drawn: string): string => `<g>${drawn}</g><g transform="matrix(-1 0 0 1 480 0)">${drawn}</g>`;

/** The trunk light and whole against the night, its hollows dark in it. */
export const trunk = (): string => {
  const heights = Array.from({ length: 77 }, (_, i) => TOP - 5 + i * 10);
  const shape = path([...heights.map((y): Point => [240 - edge(y), y]), ...heights.map((y): Point => [240 + edge(y), y]).reverse()]);
  return sheet(
    `<path d="M${LEFT} ${TOP}H${LEFT + WIDE}V${FOOT}H${LEFT}Z" fill="${BLACK}"/>` +
      cut(shape) +
      flipped(block(GRAIN.map((g) => wedge(g, 4.2)).join('')) + LEAVES.map(([x, y, turn, size]) => placed(leaf(), [x, y], turn, size)).join('')) +
      block(Object.values(PLACES).map((p) => path(hexagon(p, HOLLOW, 0))).join(''), 5) +
      block(doorway(3)),
  );
};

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
