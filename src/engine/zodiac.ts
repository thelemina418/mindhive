/**
 * The zodiac (05-zodiac.md): the twelve signs, the first tier of upgrades
 * bought with honey, each strengthening its ruling planet. The catalogue and
 * the queries over a state's sign levels. Pure.
 */
import { add, div, gte, log10, lte, mul, pow, sub, toNumber, ZERO, type Num } from './num';
import type { Planet } from './hive';
import { TUNING, type Element } from './catalogue';
import { unsealedPlanets } from './habits';
import type { GameState, Sign } from './state';

export interface SignInfo {
  readonly name: Sign;
  readonly symbol: string;
  /** The planet the sign strengthens; the sign opens once it is unsealed. */
  readonly ruler: Planet;
  /** The element of the sign's triplicity. */
  readonly element: Element;
}

/** The twelve signs, in zodiac order. */
export const SIGNS: readonly SignInfo[] = [
  { name: 'Aries', symbol: '♈', ruler: 'Mars', element: 'Fire' },
  { name: 'Taurus', symbol: '♉', ruler: 'Venus', element: 'Earth' },
  { name: 'Gemini', symbol: '♊', ruler: 'Mercury', element: 'Air' },
  { name: 'Cancer', symbol: '♋', ruler: 'Moon', element: 'Water' },
  { name: 'Leo', symbol: '♌', ruler: 'Sun', element: 'Fire' },
  { name: 'Virgo', symbol: '♍', ruler: 'Mercury', element: 'Earth' },
  { name: 'Libra', symbol: '♎', ruler: 'Venus', element: 'Air' },
  { name: 'Scorpio', symbol: '♏', ruler: 'Mars', element: 'Water' },
  { name: 'Sagittarius', symbol: '♐', ruler: 'Jupiter', element: 'Fire' },
  { name: 'Capricorn', symbol: '♑', ruler: 'Saturn', element: 'Earth' },
  { name: 'Aquarius', symbol: '♒', ruler: 'Saturn', element: 'Air' },
  { name: 'Pisces', symbol: '♓', ruler: 'Jupiter', element: 'Water' },
];

/**
 * The honey multiplier for qi of `element` arriving at the Heart:
 * 1 + triplicityBonus × the sum of the levels of that element's three signs.
 */
export const elementBonus = (zodiac: GameState['zodiac'], element: Element): number =>
  1 + TUNING.zodiac.triplicityBonus * SIGNS.reduce((sum, s) => sum + (s.element === element ? (zodiac[s.name] ?? 0) : 0), 0);

const info = (sign: Sign): SignInfo => SIGNS.find((s) => s.name === sign)!;

/** Whether `sign` can be bought from: its ruler is unsealed. */
export const signOpen = (state: Pick<GameState, 'unsealed'>, sign: Sign): boolean =>
  unsealedPlanets(state).includes(info(sign).ruler);

/** The cost of `sign`'s next level, base × costGrowth^level, or null for a sign with no base cost. */
export function signCost(state: Pick<GameState, 'zodiac'>, sign: Sign): Num | null {
  const base = TUNING.zodiac.baseCost[sign];
  if (base === undefined) return null;
  return mul(base, pow(TUNING.zodiac.costGrowth, state.zodiac[sign] ?? 0));
}

/** Whether `sign` is open and its next level is affordable now. */
export function signAffordable(state: Pick<GameState, 'unsealed' | 'zodiac' | 'honey'>, sign: Sign): boolean {
  const cost = signCost(state, sign);
  return cost !== null && signOpen(state, sign) && gte(state.honey, cost);
}

/** Whether any open sign's next level is affordable now. */
export const anySignAffordable = (state: Pick<GameState, 'unsealed' | 'zodiac' | 'honey'>): boolean =>
  SIGNS.some((s) => signAffordable(state, s.name));

/**
 * The levels a bulk purchase pays one at a time; any beyond are paid in
 * closed form first. At most 64, and few enough that the cheapest of them is
 * within 1e12 of the dearest, so subtracting it still changes honey (Num
 * drops an addend about 1e15 or more below the other): 28 at ×2.6 a level.
 */
const stepped = (g: number): number => Math.min(64, Math.floor(12 / Math.log10(g)));

/**
 * How many levels of `sign` honey covers now, bought from its current level
 * up, and the honey left after them, paid one level at a time just as +1 buys
 * would: honey exactly equal to the total of k levels buys k, and what is left
 * is below the next level's cost. Levels beyond the last `stepped` of the
 * geometric-series estimate are paid in closed form first, where honey is too
 * large for float error to matter.
 */
function bulk(state: Pick<GameState, 'zodiac' | 'honey'>, sign: Sign, first: Num): { count: number; left: Num } {
  const g = TUNING.zodiac.costGrowth;
  const level = state.zodiac[sign] ?? 0;
  const series = (k: number): Num => div(mul(first, sub(pow(g, k), 1)), g - 1);
  const estimate = Math.floor(toNumber(div(log10(add(1, div(mul(state.honey, g - 1), first))), Math.log10(g))));
  const step = stepped(g);
  let count = Math.max(0, estimate - step);
  while (count > 0 && !lte(series(count), state.honey)) count = Math.max(0, count - step);
  let left = count === 0 ? state.honey : sub(state.honey, series(count));
  for (;;) {
    const next = signCost({ zodiac: { [sign]: level + count } }, sign)!;
    const after = sub(left, next);
    // The last guard stops a cost too small to change honey at all.
    if (!lte(next, left) || after.eq(left)) return { count, left };
    count += 1;
    left = after;
  }
}

/**
 * How many levels of `sign` honey covers now, and their total cost: zero
 * levels, costing zero, for a sealed sign or one with no cost. After paying
 * `cost` honey is below the next level's cost.
 */
export function maxBuy(state: Pick<GameState, 'unsealed' | 'zodiac' | 'honey'>, sign: Sign): { count: number; cost: Num } {
  const first = signCost(state, sign);
  if (first === null || !signOpen(state, sign)) return { count: 0, cost: ZERO };
  const { count, left } = bulk(state, sign, first);
  return { count, cost: sub(state.honey, left) };
}

/**
 * Buys one level of `sign`, spending exactly its cost, or with `max` as many
 * as honey covers (`maxBuy`). Refused outside tending, with an honesty report
 * owed (honey not yet earned can't be spent), on a sealed sign, on one with no
 * cost, or when honey is short of the next level: the very same state comes
 * back.
 */
export function buySign(state: GameState, sign: Sign, max = false): GameState {
  if (state.session.mode !== 'tending' || state.honesty || !signAffordable(state, sign)) return state;
  const cost = signCost(state, sign)!;
  const { count, left } = max ? bulk(state, sign, cost) : { count: 1, left: sub(state.honey, cost) };
  return { ...state, honey: left, zodiac: { ...state.zodiac, [sign]: (state.zodiac[sign] ?? 0) + count } };
}

/**
 * The multiplier on the qi leaving `planet`'s glyphs:
 * rulerMultiplier^(the sum of the levels of the signs it rules), ×1 with none.
 */
export function rulerMultiplier(zodiac: GameState['zodiac'], planet: Planet): number {
  const levels = SIGNS.reduce((n, s) => (s.ruler === planet ? n + (zodiac[s.name] ?? 0) : n), 0);
  return TUNING.zodiac.rulerMultiplier ** levels;
}
