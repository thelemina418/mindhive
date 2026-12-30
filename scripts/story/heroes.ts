/** The Heroes as the story draws them (ADR 0043): bees face on, head and shoulders, each by its own mark, and one from behind. */
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, mirrored, mix, numbers, PAPER, path, placed, ribbon, rimmed, stroke, wedge, within, type Point } from './line';

/** Down in rows, as a roof is thatched: tufts from `top` to `foot`, as far out as `reach` says, falling away from the middle. */
function thatch(seed: number, top: number, foot: number, reach: (y: number) => number, long: number, half: number, step = 15): string {
  const rnd = numbers(seed);
  let d = '';
  for (let y = top; y < foot; y += long * 0.52)
    for (let x = -reach(y); x <= reach(y); x += step) {
      const at = x + rnd(-3, 3);
      const lean = at * 0.16;
      d += wedge([[240 + at, y + rnd(-4, 4)], [240 + at + lean * 0.6, y + long * 0.5], [240 + at + lean, y + long * rnd(0.85, 1.1)]], half * rnd(0.8, 1.15));
    }
  return cut(d);
}

const HEAD = 'M240 152C282 146 320 164 324 206C328 252 292 302 262 320C252 326 228 326 218 320C188 302 152 252 156 206C160 164 198 146 240 152Z';
const EYE = 'M294 168C320 176 328 214 314 250C306 272 288 278 280 262C270 236 272 186 294 168Z';
const LID = 'M274 232C284 248 306 246 318 230';

interface Looks {
  /** Whether its eyes are shut. */
  readonly shut?: boolean;
  /** Its feelers, each side's its own path. */
  readonly feelers: string;
  /** What is its own, over its face. */
  readonly over?: string;
}

/** The facets of an eye, which light catches. */
const facets = (): string => {
  let d = '';
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) d += path(hexagon([284 + (i + (j % 2) / 2) * 10.4, 184 + j * 9.4], 3.3 - j * 0.28));
  return `<g transform="translate(-1 0)">${clipped('eye', EYE, cut(d))}</g>`;
};

/** A bee's face. */
const visage = ({ shut = false, feelers, over = '' }: Looks): string =>
  stroke(feelers, 15, BLACK) +
  stroke(feelers, 7) +
  block(HEAD, 14) +
  cut(HEAD) +
  mirrored(
    fill(([[[248, 158], [262, 176], [264, 196]], [[262, 156], [274, 166], [276, 180]], [[272, 270], [266, 288], [250, 300]], [[284, 278], [276, 296], [262, 308]], [[262, 212], [268, 232], [266, 252]]] satisfies Point[][]).map((l) => wedge(l, 2.6)).join(''), BLACK) +
      (shut ? stroke(EYE, 2, BLACK) + stroke(LID, 6, BLACK) + stroke('M280 243l-4 9M292 247l-1 10M305 243l4 9', 2.6, BLACK) : fill(EYE, BLACK) + facets()) +
      // Its jaws, crossed under its face.
      rimmed('M244 316C258 312 264 324 256 340C250 348 240 346 238 340Z', 3),
  ) +
  stroke('M216 262C226 252 254 252 264 262L258 300C250 308 230 308 222 300Z', 3, BLACK) +
  fill(path(hexagon([240, 172], 4.6)) + path(hexagon([230, 184], 4.2)) + path(hexagon([250, 184], 4.2)), BLACK) +
  over;

const FORE = 'M262 182C276 160 278 142 284 128C300 112 324 104 346 108';

/** A foreleg from the shoulder at `from`, by its elbow, to its claw. */
const leg = (line: readonly Point[]): string => {
  const r = ribbon(curve(line, 12), (t) => mix(10, 4.5, t));
  return block(r.outline, 8) + cut(r.outline) + stroke(line.slice(1, -1).map(([x, y]) => `M${x - 7} ${y - 4}l14 8`).join(''), 3, BLACK);
};

const shoulders = (y: number): number => 40 + 124 * within((y - 318) / 110) ** 0.55;

/** What is left of the sting: the point up, three barbs a side, and its shaft broken off at the foot. */
const STING = 'M0 -128C5 -112 8 -96 9 -80L21 -62L10 -66L10 -44L22 -26L10 -30L10 -6L22 12L10 8L9 88L3 78L-2 94L-6 80L-10 86L-10 8L-22 12L-10 -6L-10 -30L-22 -26L-10 -44L-10 -66L-21 -62L-9 -80C-8 -96 -5 -112 0 -128Z';
export const sting = (): string => block(STING, 9) + fill(STING, HONEY) + stroke('M0 -100V66', 2.4, BLACK);

/** The Warrior: one feeler broken short, a cut across an eye, plates at its shoulders, and the sting it pulled out of the gate. */
export const warrior = (): string => {
  const plates = 'M396 460C408 410 384 362 322 346C300 344 286 352 284 366C318 372 340 402 340 460Z';
  return (
    thatch(7, 316, 470, shoulders, 44, 5) +
    mirrored(rimmed(plates, 3.4) + stroke('M300 356C344 366 368 404 366 458M330 352C376 368 390 410 384 458', 2.6)) +
    visage({ feelers: `${FORE}M218 182C206 164 206 152 200 142`, over: stroke('M206 166L158 274', 17, BLACK) + stroke('M206 166L158 274', 6) }) +
    placed(sting(), [356, 318], 3, 1.24) +
    leg([[330, 470], [306, 440], [322, 408], [352, 396]])
  );
};

/** The Architect: feelers set together as a pair of compasses, over one cell with the lines it was drawn from. */
export const architect = (cell: Point): string => {
  const [x, y] = cell;
  const lines = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    return path([[x + 54 * Math.cos(a), y + 54 * Math.sin(a)], [x + 92 * Math.cos(a), y + 92 * Math.sin(a)]], true);
  }).join('');
  return (
    thatch(19, 316, 470, (at) => shoulders(at) * 0.86, 40, 4) +
    visage({ feelers: 'M262 180C276 150 268 118 242 92M218 180C204 150 212 118 238 92' }) +
    block(path(hexagon([240, 88], 9)), 8) +
    cut(path(hexagon([240, 88], 9))) +
    block(path(hexagon(cell, 62)), 10) +
    `<circle cx="${x}" cy="${y}" r="80" fill="none" stroke="${PAPER}" stroke-width="2"/>` +
    stroke(lines, 2) +
    cut(path(hexagon(cell, 56))) +
    fill(path(hexagon(cell, 48)), BLACK) +
    fill(path(hexagon(cell, 42)), HONEY) +
    leg([[128, 400], [112, 440], [146, 470], [x - 52, y - 16]]) +
    leg([[352, 400], [368, 440], [334, 470], [x + 52, y - 16]])
  );
};

/** The Matriarch: old, its eyes shut, three cells for a crown, and a louse on its shoulder. */
export const matriarch = (): string =>
  thatch(31, 296, 500, (y) => 70 + 130 * within((y - 296) / 130) ** 0.6, 52, 6.4, 17) +
  visage({ shut: true, feelers: 'M262 182C280 150 318 140 336 166C346 182 344 206 338 220M218 182C200 150 162 140 144 166C134 182 136 206 142 220' }) +
  ([[-30, 130], [0, 120], [30, 130]] as const).map(([dx, y]) => block(path(hexagon([240 + dx, y + 8], 17)), 8) + cut(path(hexagon([240 + dx, y + 8], 16))) + fill(path(hexagon([240 + dx, y + 8], 9)), BLACK)).join('') +
  placed(`<circle r="26" fill="${BLACK}"/>` + stroke('M-12 -6L-22 -14M-13 2L-25 2M-10 9L-20 17M12 -6L22 -14M13 2L25 2M10 9L20 17', 4) + rimmed('M0 -17C11 -17 15 -6 14 4C13 14 7 19 0 19C-7 19 -13 14 -14 4C-15 -6 -11 -17 0 -17Z', 3.4) + stroke('M-9 -4Q0 1 9 -4M-10 6Q0 11 10 6', 2.2), [354, 362], 28, 1.15);

/** A bee from behind, going up and away, its wings folded: the Warrior's, with the sting across its back. */
export const fromBehind = (): string => {
  const wing = 'M8 -26C34 -8 52 60 40 112C30 118 12 84 4 -8Z';
  const tail = 'M0 -10C30 0 38 40 30 82C22 112 8 128 0 134C-8 128 -22 112 -30 82C-38 40 -30 0 0 -10Z';
  const half = (d: string) => `<g>${d}</g><g transform="scale(-1 1)">${d}</g>`;
  return (
    half(stroke('M20 -40C40 -46 50 -34 58 -46M24 -24C46 -20 56 -4 70 -8', 13, BLACK) + stroke('M20 -40C40 -46 50 -34 58 -46M24 -24C46 -20 56 -4 70 -8', 5.5)) +
    block(tail, 10) +
    cut(tail) +
    clipped('behind', tail, [24, 50, 76, 102].map((y) => stroke(`M-44 ${y}Q0 ${y + 18} 44 ${y}`, 13, BLACK)).join('')) +
    half(block(wing, 8) + cut(wing) + stroke('M10 -20C26 16 36 60 36 104M14 0L30 24M22 22L40 52M28 44L42 76', 2.2, BLACK)) +
    block('M0 -66C24 -66 34 -50 32 -32C30 -12 16 -2 0 -2C-16 -2 -30 -12 -32 -32C-34 -50 -24 -66 0 -66Z', 9) +
    cut(ribbonFur()) +
    stroke('M9 -92C14 -112 22 -120 34 -126M-8 -92C-12 -102 -14 -106 -18 -110', 11, BLACK) +
    stroke('M9 -92C14 -112 22 -120 34 -126M-8 -92C-12 -102 -14 -106 -18 -110', 4.6) +
    block('M0 -98C16 -98 24 -90 23 -80C22 -68 12 -62 0 -62C-12 -62 -22 -68 -23 -80C-24 -90 -16 -98 0 -98Z', 7) +
    cut('M0 -98C16 -98 24 -90 23 -80C22 -68 12 -62 0 -62C-12 -62 -22 -68 -23 -80C-24 -90 -16 -98 0 -98Z') +
    placed(sting(), [0, -14], 38, 0.66)
  );
};

/** The down between its wings, from above. */
const ribbonFur = (): string => {
  const rnd = numbers(3);
  let d = '';
  for (let r = 6; r < 32; r += 8)
    for (let i = 0; i < 6 + r / 1.6; i++) {
      const a = (i / (6 + r / 1.6)) * Math.PI * 2 + r;
      d += wedge([[r * Math.cos(a), -34 + r * Math.sin(a) * 0.95], [(r + 6) * Math.cos(a + 0.08), -34 + (r + 6) * Math.sin(a + 0.08) * 0.95], [(r + 12) * Math.cos(a + 0.1), -34 + (r + 12) * Math.sin(a + 0.1) * 0.95]], rnd(1.8, 2.8));
    }
  return d;
};
