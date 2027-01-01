/**
 * What the story's plates are cut with (ADR 0042): points, curves, wedges and
 * ribbons, written out as SVG. A plate is black ground with the light cut out
 * of it, so there are three colours and no more. Pure: the same seed cuts the
 * same plate.
 */

export type Point = readonly [number, number];

/** A plate's own colours: it is a print, so it is the same on the light sheet and the dark. */
export const BLACK = '#1b1916';
export const PAPER = '#efe6d0';
export const HONEY = '#e8a316';

export const WIDTH = 480;
export const HEIGHT = 600;

/** Numbers from `seed`, each within `from` to `to`. */
export function numbers(seed: number): (from: number, to: number) => number {
  let at = seed;
  return (from, to) => {
    at = (at * 16807) % 2147483647;
    return from + ((to - from) * at) / 2147483647;
  };
}

export const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
export const within = (x: number, from = 0, to = 1): number => Math.max(from, Math.min(to, x));
const n = (x: number): string => String(Math.round(x * 10) / 10);

/** A path through `points`, closed unless `open`. */
export const path = (points: readonly Point[], open = false): string => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' ')}${open ? '' : 'Z'}`;

/** `count` points of a hexagon round `at`, pointed up. */
export const hexagon = ([x, y]: Point, r: number, turn = Math.PI / 6, count = 6): Point[] =>
  Array.from({ length: count }, (_, i) => [x + r * Math.cos((i * Math.PI) / 3 + turn), y + r * Math.sin((i * Math.PI) / 3 + turn)]);

/** A smooth line through `points`, `steps` to each span. */
export function curve(points: readonly Point[], steps = 24): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const b = points[i]!;
    const c = points[i + 1]!;
    const a = points[i - 1] ?? b;
    const d = points[i + 2] ?? c;
    const on = (k: 0 | 1, t: number) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
    for (let k = 0; k < steps; k++) out.push([on(0, k / steps), on(1, k / steps)]);
  }
  return [...out, points.at(-1)!];
}

/** A band along a line, as wide each side as `half` says at each share of its length. */
export interface Ribbon {
  readonly length: number;
  readonly half: (share: number) => number;
  /** The point `along` the line and `across` it, -1 to 1. */
  readonly at: (along: number, across: number) => Point;
  readonly outline: string;
}

export function ribbon(line: readonly Point[], half: (share: number) => number): Ribbon {
  const run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  const length = run.at(-1)!;
  const at = (along: number, across: number): Point => {
    const i = Math.max(1, run.findIndex((s) => s >= along));
    const share = within((along - run[i - 1]!) / (run[i]! - run[i - 1]! || 1));
    const a = line[Math.max(0, i - 1)]!;
    const b = line[Math.min(line.length - 1, i + 1)]!;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = half(along / length) * across;
    return [mix(line[i - 1]![0], line[i]![0], share) - ((b[1] - a[1]) / long) * w, mix(line[i - 1]![1], line[i]![1], share) + ((b[0] - a[0]) / long) * w];
  };
  const marks = [...Array.from({ length: Math.ceil(length / 5) }, (_, i) => i * 5), length];
  return { length, half, at, outline: path([...marks.map((s) => at(s, 1)), ...marks.map((s) => at(s, -1)).reverse()]) };
}

/** One stroke of the knife along `line`, `half` at its widest and nothing at its ends. */
export const wedge = (line: readonly Point[], half: number): string => ribbon(curve(line, 8), (t) => half * Math.sin(Math.PI * within(t, 0.02, 0.98)) ** 0.8).outline;

/** `count` cuts of light away from `at`, long and short by turns: each pair is the first's and the second's. `open` leaves out those within so many degrees of straight up. */
export function rays([x, y]: Point, count: number, from: readonly [number, number], to: readonly [number, number], half: readonly [number, number], open = 0): string {
  return Array.from({ length: count }, (_, i) => {
    if (Math.abs((((i / count) * 360 + 270) % 360) - 180) < open) return '';
    const k = (i % 2) as 0 | 1;
    const [c, s] = [Math.cos((i / count) * Math.PI * 2), Math.sin((i / count) * Math.PI * 2)];
    const belly = mix(from[k], to[k], 0.35);
    return path([
      [x + c * from[k], y + s * from[k]],
      [x + c * belly - s * half[k], y + s * belly + c * half[k]],
      [x + c * to[k], y + s * to[k]],
      [x + c * belly + s * half[k], y + s * belly - c * half[k]],
    ]);
  }).join('');
}

/** Pale wood on either side of an opening, whose edge at a height is `inner` and the wood's own far edge `outer`, with a few long cuts down its grain; or `dark`, the wood left black and the cuts pale. */
export function wood(seed: number, inner: (y: number, side: -1 | 1) => number, outer: (y: number, side: -1 | 1) => number, [top, foot]: readonly [number, number] = [-10, 610], cuts = 3, dark = false): string {
  const rnd = numbers(seed);
  const heights = Array.from({ length: 63 }, (_, i) => mix(top, foot, i / 62));
  let [pale, grain] = ['', ''];
  for (const side of [-1, 1] as const) {
    if (!dark) pale += cut(path([...heights.map((y): Point => [inner(y, side), y]), ...heights.map((y): Point => [outer(y, side), y]).reverse()]));
    for (let i = 0; i < cuts; i++)
      for (let y = top + rnd(-120, 30); y < foot - 50; ) {
        const to = Math.min(foot + 10, y + rnd(170, 320));
        const line: Point[] = [];
        for (let q = y; q <= to; q += 20) line.push([mix(inner(q, side), outer(q, side), (i + 0.75) / (cuts + 0.5)) + 3 * Math.sin(q / 44 + i * 2), q]);
        if (line.length > 3) grain += (dark ? cut : block)(wedge(line, rnd(3, 5)));
        y = to + rnd(24, 70);
      }
  }
  return pale + grain;
}

export const fill = (d: string, colour: string): string => `<path d="${d}" fill="${colour}"/>`;
/** Cut away: the paper shows. */
export const cut = (d: string): string => fill(d, PAPER);
/** Left standing: black, `edge` wider all round, which keeps it off what lies behind. */
export const block = (d: string, edge = 0): string => `<path d="${d}" fill="${BLACK}" stroke="${BLACK}" stroke-width="${edge}" stroke-linejoin="round"/>`;
export const stroke = (d: string, width: number, colour = PAPER): string => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Black with a paper line round it. */
export const rimmed = (d: string, width: number): string => `<path d="${d}" fill="${BLACK}" stroke="${PAPER}" stroke-width="${width}" stroke-linejoin="round"/>`;
export const dot = ([x, y]: Point, r: number, rim = 0): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${HONEY}"${rim ? ` stroke="${BLACK}" stroke-width="${rim}"` : ''}/>`;

/** `drawn`, moved, turned (degrees) and sized. */
export const placed = (drawn: string, [x, y]: Point, turn = 0, size: number | readonly [number, number] = 1): string =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${typeof size === 'number' ? size : size.join(' ')})">${drawn}</g>`;
/** `drawn` and its reflection in the plate's middle line. */
export const mirrored = (drawn: string): string => `<g>${drawn}</g><g transform="matrix(-1 0 0 1 ${WIDTH} 0)">${drawn}</g>`;
export const clipped = (id: string, to: string, drawn: string): string => `<clipPath id="${id}"><path d="${to}"/></clipPath><g clip-path="url(#${id})">${drawn}</g>`;

/** A whole plate. */
export const plate = (drawn: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="${BLACK}"/>${drawn}</svg>\n`;
