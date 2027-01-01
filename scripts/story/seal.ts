/**
 * Hekate's marks (ADR 0043), drawn with a ruler: her sigil, the wheel of
 * comb, which is one unbroken line folded through three equal parts with a
 * bee in the middle; the bee fitted to a hexagon, which is the game's mark;
 * and the great seal. Each in a 200-unit box centred on the origin.
 */
import { BLACK, fill, hexagon, HONEY, PAPER, path, stroke, type Point } from './line';

const UP = -Math.PI / 6;
const hex = (y: number, r: number): string => path(hexagon([0, y], r, UP));
const turned = (r: number, degrees: number): Point => [r * Math.cos((degrees * Math.PI) / 180), r * Math.sin((degrees * Math.PI) / 180)];
const ruled = (d: string, width: number, colour = PAPER): string => stroke(d, width, colour).replaceAll('round', 'butt').replace('linejoin="butt"', 'linejoin="miter"');
const both = (drawn: string): string => `<g>${drawn}</g><g transform="scale(-1 1)">${drawn}</g>`;
const thrice = (drawn: string, from = 0): string => [0, 120, 240].map((a) => `<g transform="rotate(${a + from})">${drawn}</g>`).join('');
const flame = (x: number, y: number, s: number): string => path([[x, y - 13 * s], [x + 5 * s, y], [x, y + 6 * s], [x - 5 * s, y]]);

/** Her wheel as one closed line: `folds` runs, `gap` apart, the innermost `inner` from the middle to its corners. */
export function wheel(inner: number, gap: number, folds: number): Point[] {
  const wide = Math.sqrt(3) / 2;
  const beside = (r: number, a: number, off: number): Point => {
    const [x, y] = turned(r * wide, a);
    const t = (a * Math.PI) / 180;
    return [x - off * Math.sin(t), y + off * Math.cos(t)];
  };
  const line: Point[] = [];
  for (const from of [-60, 60, 180])
    for (let i = folds - 1; i >= 0; i--) {
      const r = inner + (i * gap) / wide;
      const run = [beside(r, from, i === folds - 1 ? 0 : gap), turned(r, from + 30), turned(r, from + 90), beside(r, from + 120, i === 0 ? 0 : -gap)];
      line.push(...((folds - 1 - i) % 2 === 0 ? run : run.reverse()));
    }
  return line;
}
const wheelLine = (inner: number, gap: number, folds: number): string => path(wheel(inner, gap, folds));

/** The bee, its wings to a hexagon's corners. `fine` leaves out what is lost where it is small. */
export const ruledBee = (fine = true): string => {
  const cuts = (d: string) => (fine ? ruled(d, 1.8, BLACK) : '');
  return (
    both(
      fill(path([[7, -16], [40, -46], [76, -44], [58, -14], [11, -8]]), PAPER) +
        cuts('M9 -12L72 -42M24 -31L47 -20M40 -45L58 -15') +
        fill(path([[11, -3], [50, -4], [57, 33], [30, 28], [9, 5]]), PAPER) +
        cuts('M11 2L54 31M30 -2L28 25') +
        ruled('M5 -48L17 -66', 3) +
        fill(flame(18, -71, 0.95), HONEY),
    ) +
    fill(hex(-40, 12), PAPER) +
    fill(hex(-40, 5), BLACK) +
    fill(path([[0, -28], [12, -21], [12, 1], [0, 8], [-12, 1], [-12, -21]]), PAPER) +
    cuts('M-12 -21L12 1M12 -21L-12 1') +
    fill(path([[-13, 6], [0, 13], [13, 6], [18, 19], [0, 30], [-18, 19]]) + path([[-18, 25], [0, 36], [18, 25], [15, 38], [0, 48], [-15, 38]]) + path([[-13, 44], [0, 53], [13, 44], [0, 72]]), HONEY)
  );
};

/** How far off a line comes from: past the edge of what it is drawn on. */
const FAR = 700;

/**
 * Her wheel as three lines, for the goddess of three ways: each comes in
 * along a side of the rim, a third of a turn from the last, and winds its own
 * third of the wheel until it meets where the next began. So at every moment
 * what is drawn is the same from all three sides.
 */
function threads(): { readonly lines: readonly string[]; readonly long: number } {
  const round = wheel(47, 9.6, 5);
  // Begun halfway along the rim's right side, so no line comes in at a corner.
  const from = round.findIndex((p, i) => p[0] > 60 && Math.abs(p[0] - round[(i + 1) % round.length]![0]) < 0.01 && Math.abs(p[1] + round[(i + 1) % round.length]![1]) < 0.01);
  const start: Point = [round[from]![0], 0];
  const whole = [start, ...round.slice(from + 1), ...round.slice(0, from + 1), start];
  const apart = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const long = whole.slice(1).reduce((sum, p, i) => sum + apart(whole[i]!, p), 0) / 3;
  const line: Point[] = [[start[0], -Math.sign(whole[1]![1]) * FAR], start];
  // A little past where they meet, so no light shows between them.
  for (let i = 0, left = long + 0.5; left > 0; i++) {
    const [a, b] = [whole[i]!, whole[i + 1]!];
    const share = Math.min(1, left / apart(a, b));
    line.push([a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share]);
    left -= apart(a, b);
  }
  return { lines: [0, 120, 240].map((a) => path(line.map(([x, y]): Point => { const [c, s] = turned(1, a); return [x * c - y * s, x * s + y * c]; }), true)), long };
}

/**
 * Her sigil, drawing itself: the three lines come in and meet, then the bee is
 * there. Where it is `passing`, they go on and are drawn into the place they
 * met, and it is gone. Still where less motion is asked for.
 */
export function sigil(passing = false): string {
  const { lines, long } = threads();
  const dash = Math.ceil(long + 1);
  const [come, stay, go] = passing ? [1.9, 0.7, 1.1] : [2.4, 0, 0];
  const all = come + stay + go;
  const at = (s: number) => `${Math.round((s / all) * 1000) / 10}%`;
  const drawn = passing
    ? `.her-line{stroke-dashoffset:-${FAR + dash};animation:her-line ${all}s linear}.her-bee{opacity:0;animation:her-bee ${all}s linear}@keyframes her-line{0%{stroke-dashoffset:${dash};animation-timing-function:cubic-bezier(.35,.1,.25,1)}${at(come)},${at(come + stay)}{stroke-dashoffset:-${FAR};animation-timing-function:cubic-bezier(.6,0,.75,.6)}to{stroke-dashoffset:-${FAR + dash}}}@keyframes her-bee{0%,${at(come - 0.5)}{opacity:0}${at(come)},${at(all - 0.6)}{opacity:1}to{opacity:0}}`
    : `.her-line{animation:her-line ${come}s cubic-bezier(.35,.1,.25,1) backwards}.her-bee{animation:her-bee .7s ${come - 0.5}s ease-out backwards}@keyframes her-line{from{stroke-dashoffset:${dash}}}@keyframes her-bee{from{opacity:0}}`;
  return (
    `<style>.her-line{stroke-dasharray:${dash} 9999;stroke-dashoffset:-${FAR}}@media (prefers-reduced-motion:no-preference){${drawn}}</style>` +
    lines.map((d) => ruled(d, 4.2).replace('<path', '<path class="her-line"')).join('') +
    `<g class="her-bee"><g transform="translate(0 1) scale(.47)">${ruledBee()}</g></g>`
  );
}

/** Her sigil still, for where it is part of a scene. */
export const stillSigil = (): string => ruled(wheelLine(47, 9.6, 5), 4.2) + `<g transform="translate(0 1) scale(.47)">${ruledBee()}</g>`;

const KEY = `<path fill="${PAPER}" fill-rule="evenodd" d="${hex(-9, 8)}${hex(-9, 3.6)}"/>` + fill('M-1.7 -2H1.7V15H-1.7ZM1.7 6H7V9H1.7ZM1.7 11.5H7V14.5H1.7Z', PAPER);
const ring = (r: number, width: number): string => `<circle r="${r}" fill="none" stroke="${PAPER}" stroke-width="${width}"/>`;

/** The great seal: the wheel and the bee in a ring, with three torches and three keys. */
export const greatSeal = (): string =>
  ring(97, 2.4) +
  ring(75, 1.4) +
  thrice(`<g transform="translate(0 -87) scale(.62)">${KEY}</g>`, 60) +
  thrice(fill(flame(0, -84.2, 0.95), HONEY)) +
  ruled(Array.from({ length: 36 }, (_, i) => ([0, 1, 5].includes(i % 6) ? '' : path([turned(82, i * 10 - 90), turned(90, i * 10 - 90)], true))).join(''), 1.5) +
  ruled(wheelLine(49, 8, 3), 3.4) +
  `<g transform="translate(0 1) scale(.46)">${ruledBee()}</g>`;

/** `drawn` alone on black, a square. */
const square = (drawn: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -110 220 220" width="440" height="440"><rect x="-110" y="-110" width="220" height="220" fill="${BLACK}"/>${drawn}</svg>\n`;

/** Her sigil passing, alone and on nothing, its lines from past the edge of any screen: what is seen between one hollow and the next (`Passage.tsx`). */
export const passage = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" overflow="visible" aria-hidden="true">${sigil(true)}</svg>\n`;

/** The game's mark (`assets/icon.svg`): the bee on a black cell, plain enough to read at 16 pixels. */
export const mark = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">${fill(hex(0, 100), BLACK)}<g transform="translate(0 3) scale(1.06)">${ruledBee(false)}</g></svg>\n`;
export const seal = (): string => square(greatSeal());
