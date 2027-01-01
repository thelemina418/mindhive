/** The two the story follows (ADR 0042): the snake, which is the player, and Hekate, a bee, its crown. */
import { BLACK, block, clipped, curve, cut, dot, fill, hexagon, HONEY, mirrored, path, PAPER, placed, ribbon, rimmed, stroke, within, mix, type Point, type Ribbon } from './line';

// ---- the snake

/** Its scales, cells of comb: `rows` across the body, each `size` of the room it has. */
function scales(body: Ribbon, step: number, rows: readonly number[], size: number, from = 0): string {
  let d = '';
  for (let s = body.length * from; s < body.length; s += step)
    for (const [j, row] of rows.entries()) {
      const along = s + ((j % 2) * step) / 2;
      if (along + step / 2 > body.length || body.half(along / body.length) < 4) continue;
      d += path(hexagon([0, 0], 1, 0).map(([x, y]) => body.at(within(along + x * step * 0.44 * size, 0, body.length), row + y * 0.335 * size)));
    }
  return d;
}

/** A skin it has shed: the shape alone, lying open. */
export function shed(line: readonly Point[], widest: number): string {
  const r = ribbon(line, (t) => widest * Math.sin(Math.PI * within(t, 0.004, 0.94)) ** 0.5);
  return cut(r.outline) + stroke(r.outline, 2.2, BLACK) + stroke(scales(r, 13, [-0.6, 0, 0.6], 0.92, 0.04), 1.1, BLACK);
}

const PROFILE = 'M-16 -10C-6 -17 10 -20 22 -14C34 -8 43 -3 45 3C46 8 38 11 26 12C10 14 -6 14 -16 10Z';
const ABOVE = 'M-16 -9C-6 -17 10 -18 24 -10C38 -5 43 -3 43 0C43 3 38 5 24 10C10 18 -6 17 -16 9Z';
const STRIKING = 'M-16 -10C-6 -17 8 -21 20 -18C32 -16 44 -14 50 -8C52 -3 46 -1 40 -1C32 0 24 3 19 7C26 12 34 19 38 26C38 31 32 32 26 29C12 22 -4 16 -16 10Z';
const FANGS = 'M43 -2L41 13L37 -1ZM35 0L32 11L29 1ZM34 26L36 16L30 23Z';
const TONGUE_LINE = 'M44 5C52 5 56 2 60 -1M55 3C58 5 61 6 64 6';
const TONGUE = stroke(TONGUE_LINE, 2.2);

/** How much of a scale's room is paper in the snake's first skin; each it grows after is lighter. */
const FIRST_SKIN = 0.5;

export interface Shape {
  /** Half its width where it is widest, and at the neck. */
  readonly widest: number;
  readonly neck: number;
  /** How far along it is as wide as it gets, as a share of its length: 0.6 where not said. */
  readonly full?: number;
  /** How far apart its scales are, and the rim of light round it. */
  readonly step: number;
  readonly rim: number;
  readonly rows?: readonly number[];
  /** Its head's size, and how it is held where that isn't the way the neck goes, in degrees. */
  readonly head: number;
  readonly turn?: number;
  /** Seen from above, or with its eye shut, or its tongue out, or its mouth open to bite. */
  readonly as?: 'above' | 'asleep' | 'tasting' | 'striking';
  /** Hekate on its brow, and her size beside its head's. */
  readonly crowned?: number;
  /** How light its skin has grown: how much of each scale's room is paper; or `white`, as it is from Aethina on, and `gold` at the top of the Oak. */
  readonly skin?: number | 'white' | 'gold';
}

/** The whole snake along `line`, tail first: head and body one shape, with one rim round both. It looks to the right. Hekate, where she is on it, stands behind its eye and hides none of its face. */
export function snake(line: readonly Point[], { widest, neck, full = 0.6, step, rim, rows, head, turn, as, crowned, skin = FIRST_SKIN }: Shape): string {
  const [to, from] = [line.at(-1)!, line.at(-4)!];
  const way = turn ?? (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  const white = typeof skin === 'string';
  const flesh = skin === 'gold' ? HONEY : PAPER;
  const ink = white ? BLACK : PAPER;
  const shape = as === 'above' ? ABOVE : as === 'striking' ? STRIKING : PROFILE;
  const at = (drawn: string) => placed(drawn, to, way, head);
  const r = ribbon(line, (t) => (t < full ? mix(1.2, widest, (t / full) ** 0.75) : mix(widest, neck, (t - full) / (1 - full))));
  const mouth = as === 'striking' ? cut(FANGS) + stroke('M16 7C22 11 27 15 31 21', 1.8, ink) : stroke('M45 4C34 8 20 7 8 4', 1.8, ink);
  const eye = as === 'asleep' ? stroke('M13 -6C17 -1 24 -1 28 -5', 3, white ? BLACK : HONEY) : (skin === 'gold' ? `<circle cx="20" cy="-5" r="5.4" fill="${PAPER}" stroke="${BLACK}" stroke-width="2.2"/>` : dot([20, -5], 5.4, white ? 2.2 : 0)) + stroke('M20 -10v10', 2.4, BLACK);
  const look = as === 'above' ? fill('M2 -3L12 0L2 3L-6 0Z', ink) : mouth + eye;
  const hers = crowned === undefined ? '' : placed(flying(), [1 + 0.35 * way * crowned, -17 - 44 * crowned], -way * 0.6, crowned);
  if (white)
    return (
      at(as === 'tasting' ? block(TONGUE_LINE, 7) + TONGUE : '') +
      block(r.outline, rim * 1.6) +
      at(block(shape, (rim * 1.6) / head)) +
      fill(r.outline, flesh) +
      at(fill(shape, flesh)) +
      stroke(scales(r, step, rows ?? [-0.6, 0, 0.6], 0.9, 0.05), Math.max(1.1, step / 11), BLACK) +
      at(look + hers)
    );
  return (
    at(as === 'tasting' ? TONGUE : '') +
    rimmed(r.outline, rim) +
    at(rimmed(shape, rim / head)) +
    block(r.outline, 1.5) +
    at(block(shape, 1.5 / head)) +
    cut(scales(r, step, rows ?? [-0.6, 0, 0.6], skin, 0.05)) +
    at(look + hers)
  );
}

/** Its coils, each a height, its reach across and down, and half the body's width. */
const COILS = [
  [556, 178, 30, 25],
  [517, 140, 25, 23],
  [482, 103, 20, 20],
] as const;
type Coil = (typeof COILS)[number];

const halfTurn = ([y, rx, ry]: Coil, from: number, to: number): Point[] => Array.from({ length: 61 }, (_, i) => [240 + rx * Math.cos(mix(from, to, i / 60)), y + ry * Math.sin(mix(from, to, i / 60))]);

/** Half of a coil: the far half, or the near one with its scales. */
function half(coil: Coil, near: boolean, light: number | 'white'): string {
  const from = near ? 0 : Math.PI;
  const line = path(halfTurn(coil, from, from + Math.PI), true);
  const over = path(halfTurn(coil, from - 0.03, from + Math.PI + 0.03), true);
  const flat = (d: string, width: number, colour: string) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
  const wide = 2 * coil[3];
  const cells = (size: number) => scales(ribbon(halfTurn(coil, 0.3, Math.PI - 0.3), () => coil[3]), 17, [-0.6, 0, 0.6], size);
  if (light === 'white') return flat(line, wide + 9, BLACK) + flat(over, wide, PAPER) + (near ? stroke(cells(0.9), 1.6, BLACK) : '');
  const skin = near ? cut(cells(light)) : '';
  return flat(line, wide + 12, BLACK) + flat(line, wide + 5.2, PAPER) + flat(over, wide, BLACK) + skin;
}

/** The snake coiled, its neck rising out of the coils, face on without its head. */
export function coiled(skin: number | 'white' = FIRST_SKIN): string {
  const neck = ribbon(curve([[240, 486], [250, 455], [240, 425], [240, 380]]), (t) => mix(23, 30, t));
  const last = COILS[2];
  return COILS.slice(0, 2).map((c) => half(c, false, skin) + half(c, true, skin)).join('') + half(last, false, skin) + (skin === 'white' ? block(neck.outline, 9) + cut(neck.outline) + stroke(scales(neck, 17, [-0.6, 0, 0.6], 0.9), 1.6, BLACK) : rimmed(neck.outline, 2.6) + cut(scales(neck, 17, [-0.6, 0, 0.6], skin))) + half(last, true, skin);
}

const FACE = 'M240 268C274 266 300 284 306 314C310 340 292 362 276 384C264 402 254 410 240 410C226 410 216 402 204 384C188 362 170 340 174 314C180 284 206 266 240 268Z';
/** Its face, its eyes shut, open or heavy. */
export const face = (eyes: 'shut' | 'open' | 'heavy' = 'shut', white = false): string =>
  block(FACE, 10) +
  (white ? cut(FACE) : rimmed(FACE, 3)) +
  mirrored(
    (eyes !== 'shut' ? fill('M254 334C260 320 286 318 296 331C288 345 264 347 254 334Z', HONEY) + stroke('M276 324V342', 4, BLACK) + (white ? stroke('M254 334C260 320 286 318 296 331C288 345 264 347 254 334Z', 2.6, BLACK) : '') + (eyes === 'heavy' ? block('M248 314H302V333Q276 336 250 335Z') + stroke('M252 335Q276 337 299 331', 2.6) : '') : stroke('M257 334C266 346 284 345 293 329', 5, white ? BLACK : HONEY)) +
      fill(ribbon(curve([[284, 362], [272, 380], [256, 394]], 8), (t) => 2.6 * Math.sin(Math.PI * t)).outline, white ? BLACK : PAPER) +
      fill(ribbon(curve([[245, 350], [252, 366], [248, 382]], 8), (t) => 2.4 * Math.sin(Math.PI * t)).outline, white ? BLACK : PAPER) +
      fill(ribbon(curve([[294, 340], [290, 354], [280, 366]], 8), (t) => 2.2 * Math.sin(Math.PI * t)).outline, white ? BLACK : PAPER) +
      stroke('M250 392l5 -3', 2.6, white ? BLACK : PAPER),
  );

// ---- Hekate

/** What Hekate's head and back are cut in: all of this bee but the wings and legs is honey. */
const COAT = HONEY;

const flame = ([x, y]: Point, s: number): string => `M${x} ${y - 15 * s}C${x + 7 * s} ${y - 6 * s} ${x + 6 * s} ${y + 3 * s} ${x} ${y + 4 * s}C${x - 6 * s} ${y + 3 * s} ${x - 7 * s} ${y - 6 * s} ${x} ${y - 15 * s}Z`;

/** The down of her back: strokes out from a middle. */
const down = ([x, y]: Point, from: number, to: number, count: number): string =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const reach = to * (0.94 + 0.08 * Math.sin(i * 2.4));
    const p = (r: number, turn: number) => `${(x + r * Math.cos(turn)).toFixed(1)} ${(y + r * Math.sin(turn)).toFixed(1)}`;
    return `M${p(from, a)}L${p(reach, a + 0.12)}`;
  }).join('');

const WINGS = ['M262 200C300 162 372 104 436 96C452 98 446 128 420 152C380 188 310 214 264 212Z', 'M264 214C306 210 372 204 392 222C396 240 360 254 326 250C300 246 276 232 264 222Z'];
const VEINS = 'M264 204C316 172 376 128 430 108M300 178L322 194M330 157L362 180M364 133L398 160M322 194L362 180L398 160M266 217C310 218 354 222 380 230M304 218L318 240';
const ABDOMEN = 'M240 318C224 300 211 276 213 250C214 236 224 228 240 228C256 228 266 236 267 250C269 276 256 300 240 318Z';
const BACK = 'M240 180C260 180 270 194 268 210C266 228 254 236 240 236C226 236 214 228 212 210C210 194 220 180 240 180Z';
const HEAD = 'M240 146C256 146 266 154 266 166C266 178 254 188 240 190C226 188 214 178 214 166C214 154 224 146 240 146Z';
const LEGS = 'M262 226C284 236 292 258 284 282M258 234C274 252 276 266 268 280';
const FEELERS = 'M250 148C254 128 268 122 274 108C277 100 278 92 277 84';

export const wings = (): string => mirrored(WINGS.map((d) => block(d, 12)).join('') + WINGS.map(cut).join('') + stroke(VEINS, 2.4, BLACK));

/** Hekate face on, upright, but her wings: her feelers are two torches, and the three small eyes every bee has are lit. */
export const hekate = (id: string): string =>
  mirrored([LEGS, FEELERS].map((d) => stroke(d, 9, BLACK) + stroke(d, 4)).join('') + `<path d="${flame([277, 80], 1.8)}" fill="${HONEY}" stroke="${BLACK}" stroke-width="3"/>`) +
  block(ABDOMEN, 10) +
  fill(ABDOMEN, HONEY) +
  clipped(id, ABDOMEN, [242, 258, 274, 290].map((y) => stroke(`M205 ${y}Q240 ${y + 12} 275 ${y}`, 9, BLACK)).join('')) +
  block(BACK, 8) +
  fill(BACK, COAT) +
  stroke(down([240, 208], 4, 28, 24), 2.6, BLACK) +
  block(HEAD, 7) +
  fill(HEAD, COAT) +
  mirrored(fill('M258 152C268 158 268 174 256 181C252 172 252 160 258 152Z', BLACK)) +
  ([[240, 154], [234, 162], [246, 162]] as const).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${PAPER}" stroke="${BLACK}" stroke-width="1.6"/>`).join('');

const SIDE = {
  far: 'M4 -22C14 -60 4 -112 -20 -128C-36 -124 -34 -70 -6 -20Z',
  near: 'M-2 -20C-14 -58 -52 -104 -86 -108C-100 -100 -84 -58 -14 -16Z',
  abdomen: 'M-16 -6C-34 -20 -66 -18 -84 6C-64 22 -34 20 -14 12Z',
  back: 'M-20 -6C-18 -24 10 -28 20 -10C26 6 14 20 -4 18C-16 17 -24 6 -20 -6Z',
  head: 'M18 -8C24 -18 40 -14 43 -2C44 8 38 18 30 18C20 16 14 4 18 -8Z',
};
/** Hekate from the side, flying along x. */
export const flying = (): string =>
  Object.values(SIDE).map((d) => block(d, 9)).join('') +
  cut(SIDE.far) +
  cut(SIDE.near) +
  stroke('M-6 -20C-30 -52 -60 -84 -84 -100M-22 -44L-46 -52M-40 -66L-66 -72M0 -24C0 -60 -8 -96 -20 -120M0 -62L-22 -66M-4 -90L-26 -92', 2, BLACK) +
  stroke('M8 16C14 28 24 30 26 42M0 18C2 32 12 38 10 52M-8 17C-14 32 -6 42 -14 56', 3) +
  fill(SIDE.abdomen, HONEY) +
  ['M-32 -14C-26 -4 -26 6 -30 17', 'M-48 -15C-41 -4 -41 8 -46 18', 'M-64 -9C-58 -2 -58 8 -62 14'].map((d) => stroke(d, 7, BLACK)).join('') +
  fill(SIDE.back, COAT) +
  stroke(down([0, -4], 3, 17, 16), 2.2, BLACK) +
  `<path d="${SIDE.head}" fill="${COAT}" stroke="${BLACK}" stroke-width="2"/>` +
  fill('M33 -6a6 9 0 1 0 .1 0Z', BLACK) +
  stroke('M36 -12C42 -26 50 -30 62 -28M40 -8C50 -16 58 -18 70 -14', 3) +
  ([[27, -13], [32, -12], [29.5, -8.5]] as const).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="${PAPER}" stroke="${BLACK}"/>`).join('') +
  ([[63, -28], [71, -14]] as const).map((p) => fill(flame(p, 1.05), HONEY)).join('');
