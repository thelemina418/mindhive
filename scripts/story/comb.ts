/** The old comb in Hekate's hall (#693): hung there long ago and braced with the Oak’s own wood, torn and dark, and as it is once restored, a second hive in it. */
import { worker } from './creatures';
import { snake } from './figures';
import { BLACK, block, curve, cut, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, ribbon, stroke, wedge, wood, type Point } from './line';

const R = 25;
const MIDDLE: Point = [240, 262];

/** The comb's cells, a long tongue of them hung from the beam: where each is, and how far from its middle, 0 to 1. */
const CELLS: readonly { readonly at: Point; readonly far: number; readonly row: number }[] = Array.from({ length: 9 }, (_, row) =>
  Array.from({ length: 9 }, (_, i) => {
    const at: Point = [MIDDLE[0] + (i - 4 + (row % 2) / 2) * R * Math.sqrt(3), 112 + row * R * 1.5];
    const half = 148 * Math.sqrt(Math.max(0, 1 - ((at[1] - 100) / 350) ** 2.6));
    return { at, far: Math.hypot((at[0] - MIDDLE[0]) / 150, (at[1] - MIDDLE[1]) / 170), row, inside: Math.abs(at[0] - MIDDLE[0]) < half };
  }).filter((c) => c.inside),
).flat();

/** A beam of the Oak's own wood from `from` to `to`, its grain along it. */
function beam(from: Point, to: Point, half: number, seed: number): string {
  const rnd = numbers(seed);
  const line = curve([from, [mix(from[0], to[0], 0.5) + rnd(-3, 3), mix(from[1], to[1], 0.5) + rnd(-5, 5)], to], 12);
  const r = ribbon(line, () => half);
  let grain = '';
  for (let i = 0; i < 4; i++) {
    const [a, across] = [rnd(0.02, 0.78) * r.length, rnd(-0.6, 0.6)];
    grain += wedge([r.at(a, across), r.at(a + 24, across + 0.05), r.at(Math.min(r.length, a + rnd(40, 90)), across)], 1.7);
  }
  return block(r.outline, 9) + `<path d="${r.outline}" fill="${BLACK}" stroke="${PAPER}" stroke-width="2.6"/>` + cut(grain);
}

/** A wooden peg through a beam. */
const peg = (at: Point): string => block(path(hexagon(at, 8.5)), 4) + cut(path(hexagon(at, 7.5))) + fill(path(hexagon(at, 3)), BLACK);

/** What holds it up: a beam across the roots, and a brace low over the comb. */
const frame = (): string => beam([-14, 92], [494, 84], 15, 5) + beam([-14, 292], [494, 322], 9, 9) + ([[96, 90], [240, 88], [384, 86], [62, 297], [418, 317]] as const).map(peg).join('');

/** The roots either side, as the hall's are. */
const sides = (): string => wood(61, (y, s) => 240 + s * (186 + 6 * Math.sin(y / 70 + s) - 60 * Math.max(0, (y - 400) / 110) ** 2), (_, s) => 240 + s * 260, [-10, 500], 2);

/** The hall's floor, pale and bare. */
const floor = (y: number): string => block(`M-10 ${y}C120 ${y - 8} 340 ${y + 6} 490 ${y - 4}V620H-10Z`, 8) + cut(`M-10 ${y}C120 ${y - 8} 340 ${y + 6} 490 ${y - 4}V620H-10Z`);

/** A web in the corner of beam and root: threads from the corner, and rungs hung between them. */
function web(x: number, y: number, s: 1 | -1): string {
  const ends = [0.08, 0.42, 0.78, 1.14, 1.48].map((a): Point => [x + s * 74 * Math.cos(a), y + 74 * Math.sin(a)]);
  const at = ([ex, ey]: Point, k: number): Point => [mix(x, ex, k), mix(y, ey, k)];
  const rungs = [0.35, 0.6, 0.85].map((k) => `M${ends.map((e, i) => (i === 0 ? at(e, k).join(' ') : `Q${at([(e[0] + ends[i - 1]![0]) / 2, (e[1] + ends[i - 1]![1]) / 2], k * 0.86).join(' ')} ${at(e, k).join(' ')}`)).join('')}`).join('');
  return stroke(ends.map((e) => `M${x} ${y}L${e.join(' ')}`).join('') + rungs, 1.3);
}

/** Torn: its middle gone, its lower edge ragged, a few cells fallen under it. */
function torn(): string {
  const rnd = numbers(19);
  let [whole, thin] = ['', ''];
  for (const { at, row } of CELLS) {
    const hole = Math.hypot((at[0] - 262) / 62, (at[1] - 232) / 54);
    const low = (at[1] - 330) / 90 + rnd(-0.3, 0.3);
    if (hole < 1 || low > 0.55 || (hole < 1.45 && rnd(0, 1) < 0.35)) continue;
    if (hole < 1.6 || low > 0.1) thin += path(hexagon(at, R - 3), true);
    else whole += path(hexagon(at, R - 3 - (row % 3 === 0 ? 0.6 : 0)));
  }
  const fallen = ([[330, 500, 0.2], [402, 520, 1.1], [300, 540, 0.8]] as const).map(([x, y, turn]) => path(hexagon([x, y], 13, turn).map(([a, b]) => [a, y + (b - y) * 0.55]))).join('');
  return stroke(whole, 4) + stroke(thin, 1.9) + stroke(fallen, 2.4, BLACK);
}

/** Restored: every cell whole, honey spreading from its middle. */
const whole = (): string =>
  block(CELLS.map((c) => path(hexagon(c.at, R + 6))).join(''), 8) +
  CELLS.map(({ at, far }) => (far < 0.62 ? fill(path(hexagon(at, R - 2.6)), HONEY) : stroke(path(hexagon(at, R - 3)), Number(mix(5.4, 2.6, Math.min(1, (far - 0.6) / 0.6)).toFixed(1))))).join('');

const BODY = { widest: 17, neck: 13, step: 14, rim: 7 } as const;

/** The comb before the snake has seen to it. */
export const oldComb = (): string =>
  plate(sides() + floor(470) + torn() + frame() + web(58, 106, 1) + web(424, 101, -1) + snake(curve([[24, 640], [60, 580], [140, 566], [196, 588], [186, 536], [130, 510], [112, 462], [128, 424]]), { ...BODY, head: 1.36, turn: -52, crowned: 0.62 }));

/** The comb restored, bees at home in it. */
export const combRestored = (): string =>
  plate(
    sides() +
      floor(470) +
      whole() +
      frame() +
      ([[112, 196, 32], [366, 168, 160], [398, 384, 205], [70, 384, 200], [330, 60, 120]] as const).map(([x, y, turn]) => placed(worker(), [x, y], turn, 0.86)).join('') +
      snake(curve([[470, 650], [420, 584], [330, 574], [262, 596], [190, 584], [150, 540], [178, 498], [214, 470]]), { ...BODY, head: 1.36, turn: -58, crowned: 0.62 }),
  );
