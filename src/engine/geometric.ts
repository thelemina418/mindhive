/**
 * Buying levels whose costs grow geometrically, first × growth^k, as the
 * zodiac's signs and the decans do: how many levels a purse covers. Pure.
 */
import { add, div, log10, lte, mul, pow, sub, toNumber, type Num } from './num';

/**
 * The levels a bulk purchase pays one at a time; any beyond are paid in
 * closed form first. At most 64, and few enough that the cheapest of them is
 * within 1e12 of the dearest, so subtracting it still changes the purse (Num
 * drops an addend about 1e15 or more below the other): 58 at ×1.6 a level.
 */
const singlyPaidLevels = (g: number): number => Math.min(64, Math.floor(12 / Math.log10(g)));

/**
 * How many levels `purse` covers, the k-th next costing `costAt(k)` (each ×`g`
 * the one before), and what is left after them, paid one level at a time just as +1
 * buys would: a purse exactly equal to the total of k levels buys k, and what
 * is left is below the next level's cost. Levels beyond the last
 * `singlyPaidLevels` of the geometric-series estimate are paid in closed form
 * first, where the purse is too large for float error to matter.
 */
export function affordLevels(purse: Num, g: number, costAt: (k: number) => Num): { count: number; left: Num } {
  const first = costAt(0);
  const series = (k: number): Num => div(mul(first, sub(pow(g, k), 1)), g - 1);
  const estimate = Math.floor(toNumber(div(log10(add(1, div(mul(purse, g - 1), first))), Math.log10(g))));
  const step = singlyPaidLevels(g);
  let count = Math.max(0, estimate - step);
  while (count > 0 && !lte(series(count), purse)) count = Math.max(0, count - step);
  let left = count === 0 ? purse : sub(purse, series(count));
  for (;;) {
    // Each cost as its own query gives it, so a bulk buy spends exactly what single buys would.
    const next = costAt(count);
    const after = sub(left, next);
    // The last guard stops a cost too small to change the purse at all.
    if (!lte(next, left) || after.eq(left)) return { count, left };
    count += 1;
    left = after;
  }
}
