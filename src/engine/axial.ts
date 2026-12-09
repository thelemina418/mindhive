/**
 * Axial keys (spec 02, The map): a cell is keyed `"q,r"` by its axial
 * coordinates, the Heart at the origin on every shell. Imports nothing, so
 * the map, the formations and the shells may all import it.
 */

/** The axial key of the Heart, the origin of every shell's ground. */
export const HEART = '0,0';

export const keyOf = (q: number, r: number): string => `${q},${r}`;

/** Each key's coordinates as parsed: parsing was a fifth of a long pace run (#291). */
const AXIAL = new Map<string, { readonly q: number; readonly r: number }>();

/** The axial coordinates of a key. */
export function axialOf(key: string): { readonly q: number; readonly r: number } {
  const known = AXIAL.get(key);
  if (known) return known;
  const [q, r] = key.split(',').map(Number);
  const axial = { q: q!, r: r! };
  AXIAL.set(key, axial);
  return axial;
}

/** The six steps to a cell's neighbours. */
export const STEPS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const;

/** Every cell beside `key`, ground or not. */
export function around(key: string): string[] {
  const { q, r } = axialOf(key);
  return STEPS.map(([dq, dr]) => keyOf(q + dq, r + dr));
}

/** The straight distance in cells between two keys, across gaps or not: for what is only drawn, never for a rule. */
export function hexDistance(a: string, b: string): number {
  const x = axialOf(a);
  const y = axialOf(b);
  const dq = x.q - y.q;
  const dr = x.r - y.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}
