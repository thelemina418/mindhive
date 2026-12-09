/** The three directions: one channel map, three drawings of it. */

export type DirId = 'a' | 'b' | 'c';

export interface Direction {
  readonly id: DirId;
  readonly name: string;
  readonly caption: string;
  /** Lilith's fill at her shallowest and deepest ground (darkening with depth). */
  readonly shellShallow: string;
  readonly shellDeep: string;
  /** How cells are cut: engraved lines, soft comb walls, or merged masses. */
  readonly cut: 'line' | 'comb' | 'mass';
  readonly texture: 'stipple' | 'pits' | 'rings';
  readonly contest: 'arc' | 'band' | 'walls';
  readonly building: 'line' | 'solid';
}

export const DIRECTIONS: Readonly<Record<DirId, Direction>> = {
  a: {
    id: 'a',
    name: 'Plate',
    caption: 'A · Plate — engraved naturalist: line-led, a light wax wash, stippled deposits; the contest kept as rim arc and notches.',
    shellShallow: '#463c52',
    shellDeep: '#121016',
    cut: 'line',
    texture: 'stipple',
    contest: 'arc',
    building: 'line',
  },
  b: {
    id: 'b',
    name: 'Comb',
    caption: 'B · Comb — wax and honey: full soft-walled fills, pitted deposits; the contest redrawn as a wax rim bitten at its head.',
    shellShallow: '#5b4f68',
    shellDeep: '#231d2b',
    cut: 'comb',
    texture: 'pits',
    contest: 'band',
    building: 'solid',
  },
  c: {
    id: 'c',
    name: 'Front',
    caption: 'C · Front — two bodies: hive and shell as unbroken masses, hatched deposits; the contest drawn as walls along the line they meet.',
    shellShallow: '#4e4360',
    shellDeep: '#161219',
    cut: 'mass',
    texture: 'rings',
    contest: 'walls',
    building: 'solid',
  },
};

/** Mixes two hex colours: `t` 0 is `a`, 1 is `b`. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
