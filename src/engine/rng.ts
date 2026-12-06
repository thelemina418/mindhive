/**
 * The engine's one source of rolls: a small seeded PRNG (mulberry32). The
 * engine never draws a seed; the host hands one in for a new game.
 */

/** A seed as the state keeps it: a whole number in [0, 2^32). */
export const toSeed = (x: number): number => (Number.isFinite(x) ? Math.floor(Math.abs(x)) >>> 0 : 0);

/** Rolls in [0, 1) from `seed`, the same sequence for the same seed. */
export function rolls(seed: number): () => number {
  let a = toSeed(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
