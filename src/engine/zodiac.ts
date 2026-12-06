/**
 * The zodiac (05-zodiac.md): the twelve signs, bought with honey a level at
 * a time, each opening once its ruler is unsealed. A sign no longer
 * strengthens its ruler (ADR 0015): it acts on qi of its element by its
 * modality (`modality.ts`, #207), and the element levels (`elements.ts`) set
 * what qi is worth. The catalogue and the queries over a state's sign levels. Pure.
 */
import { gte, mul, pow, sub, ZERO, type Num } from './num';
import { affordLevels } from './geometric';
import type { Planet } from './hive';
import { TUNING, type TintElement } from './catalogue';
import { unsealedPlanets } from './habits';
import { arcOf, arcReached } from './arc';
import { ELEMENT_LEVELS, elementAffordable } from './elements';
import type { GameState, Sign, SignLevels } from './state';
import type { Modality } from './modality';

export { TRIPLICITY, type Modality } from './modality';

export interface SignInfo {
  readonly name: Sign;
  readonly symbol: string;
  /** The sign's ruler: the sign opens once it is unsealed. */
  readonly ruler: Planet;
  /** The element of the sign's triplicity: one of the four, never Spirit. The sign acts on its qi. */
  readonly element: TintElement;
  /** How it acts on that qi (#207): cardinal generates, fixed multiplies, mutable spreads. */
  readonly modality: Modality;
}

/** The twelve signs, in zodiac order. */
export const SIGNS: readonly SignInfo[] = [
  { name: 'Aries', symbol: '♈', ruler: 'Mars', element: 'Fire', modality: 'cardinal' },
  { name: 'Taurus', symbol: '♉', ruler: 'Venus', element: 'Earth', modality: 'fixed' },
  { name: 'Gemini', symbol: '♊', ruler: 'Mercury', element: 'Air', modality: 'mutable' },
  { name: 'Cancer', symbol: '♋', ruler: 'Moon', element: 'Water', modality: 'cardinal' },
  { name: 'Leo', symbol: '♌', ruler: 'Sun', element: 'Fire', modality: 'fixed' },
  { name: 'Virgo', symbol: '♍', ruler: 'Mercury', element: 'Earth', modality: 'mutable' },
  { name: 'Libra', symbol: '♎', ruler: 'Venus', element: 'Air', modality: 'cardinal' },
  { name: 'Scorpio', symbol: '♏', ruler: 'Mars', element: 'Water', modality: 'fixed' },
  { name: 'Sagittarius', symbol: '♐', ruler: 'Jupiter', element: 'Fire', modality: 'mutable' },
  { name: 'Capricorn', symbol: '♑', ruler: 'Saturn', element: 'Earth', modality: 'cardinal' },
  { name: 'Aquarius', symbol: '♒', ruler: 'Saturn', element: 'Air', modality: 'fixed' },
  { name: 'Pisces', symbol: '♓', ruler: 'Jupiter', element: 'Water', modality: 'mutable' },
];

/** The sum of the levels of the signs `which` picks, every sign by default. */
export const levelsOf = (zodiac: SignLevels, which: (s: SignInfo) => boolean = () => true): number =>
  SIGNS.reduce((sum, s) => (which(s) ? sum + (zodiac[s.name] ?? 0) : sum), 0);

/** Whether `x` names one of the twelve signs. */
export const isSign = (x: unknown): x is Sign => SIGNS.some((s) => s.name === x);

/** `sign`'s catalogue entry: its symbol, ruler and element. */
export const signInfo = (sign: Sign): SignInfo => SIGNS.find((s) => s.name === sign)!;

/** The facts whether a sign is open reads: the arc's and the unsealed planets. */
type Opening = Pick<GameState, 'unsealed' | 'swarms' | 'abyssCrossed'>;

/** Whether `sign` can be bought from: from Albedo (spec 19), once its ruler is unsealed. */
export const signOpen = (state: Opening, sign: Sign): boolean =>
  arcReached(arcOf(state), 'Albedo') && unsealedPlanets(state).includes(signInfo(sign).ruler);

/** The cost of `sign`'s next level, base × costGrowth^level, or null for a sign with no base cost. */
export function signCost(state: Pick<GameState, 'zodiac'>, sign: Sign): Num | null {
  const base = TUNING.zodiac.baseCost[sign];
  if (base === undefined) return null;
  return mul(base, pow(TUNING.zodiac.costGrowth, state.zodiac[sign] ?? 0));
}

/** Whether `sign` is open and its next level is affordable now. */
export function signAffordable(state: Opening & Pick<GameState, 'zodiac' | 'honey'>, sign: Sign): boolean {
  const cost = signCost(state, sign);
  return cost !== null && signOpen(state, sign) && gte(state.honey, cost);
}

/** Whether any open sign's next level is affordable now. */
export const anySignAffordable = (state: Opening & Pick<GameState, 'zodiac' | 'honey'>): boolean =>
  SIGNS.some((s) => signAffordable(state, s.name));

/** Whether anything in the zodiac is affordable now: an element level's next level, or an open sign's. */
export const zodiacAffordable = (state: Opening & Pick<GameState, 'zodiac' | 'elements' | 'honey'>): boolean =>
  ELEMENT_LEVELS.some((e) => elementAffordable(state, e)) || anySignAffordable(state);

/** The cost of the k-th next level of `sign`, from its current level up. */
const levelCost = (state: Pick<GameState, 'zodiac'>, sign: Sign) => (k: number): Num =>
  signCost({ zodiac: { [sign]: (state.zodiac[sign] ?? 0) + k } }, sign)!;

/**
 * How many levels of `sign` honey covers now, and their total cost: zero
 * levels, costing zero, for a sealed sign or one with no cost. After paying
 * `cost` honey is below the next level's cost.
 */
export function maxBuy(state: Opening & Pick<GameState, 'zodiac' | 'honey'>, sign: Sign): { count: number; cost: Num } {
  const first = signCost(state, sign);
  if (first === null || !signOpen(state, sign)) return { count: 0, cost: ZERO };
  const { count, left } = affordLevels(state.honey, TUNING.zodiac.costGrowth, levelCost(state, sign));
  return { count, cost: sub(state.honey, left) };
}

/**
 * The per-sign counts the focus panel shows (spec 10): for each open sign, how
 * many levels the current honey buys now, one at a time at rising cost, each
 * sign counted on the whole of the honey, by the bulk-buy rule (`maxBuy`,
 * `affordLevels`) that auto-buy and a shift-click use. A sign that can't
 * afford a level, or is sealed, is left out. Zodiac order.
 */
export function affordableCounts(state: Opening & Pick<GameState, 'zodiac' | 'honey'>): Partial<Record<Sign, number>> {
  const counts: Partial<Record<Sign, number>> = {};
  for (const { name } of SIGNS) {
    const { count } = maxBuy(state, name);
    if (count > 0) counts[name] = count;
  }
  return counts;
}

/**
 * Buys one level of `sign`, spending exactly its cost, or with `max` as many
 * as honey covers (`maxBuy`). When it may be bought is `permits`'s (tending,
 * no honesty report owed: honey not yet earned can't be spent); refused on a
 * sealed sign, on one with no cost, or when honey is short of the next level:
 * the very same state comes back.
 */
export function buySign(state: GameState, sign: Sign, max = false): GameState {
  if (!signAffordable(state, sign)) return state;
  const cost = signCost(state, sign)!;
  const { count, left } = max ? affordLevels(state.honey, TUNING.zodiac.costGrowth, levelCost(state, sign)) : { count: 1, left: sub(state.honey, cost) };
  return { ...state, honey: left, zodiac: { ...state.zodiac, [sign]: (state.zodiac[sign] ?? 0) + count } };
}

