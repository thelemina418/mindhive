/**
 * The zodiac (05-zodiac.md): the twelve signs, the first tier of upgrades
 * bought with honey, each strengthening its ruling planet. The catalogue and
 * the queries over a state's sign levels. Pure.
 */
import { gte, mul, pow, sub, type Num } from './num';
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
 * Buys one level of `sign`, spending exactly its cost. Refused outside
 * tending, with an honesty report owed (honey not yet earned can't be spent),
 * on a sealed sign, on one with no cost, or when honey is short: the very same
 * state comes back.
 */
export function buySign(state: GameState, sign: Sign): GameState {
  if (state.session.mode !== 'tending' || state.honesty || !signAffordable(state, sign)) return state;
  const cost = signCost(state, sign)!;
  return { ...state, honey: sub(state.honey, cost), zodiac: { ...state.zodiac, [sign]: (state.zodiac[sign] ?? 0) + 1 } };
}

/**
 * The multiplier on the qi leaving `planet`'s glyphs:
 * rulerMultiplier^(the sum of the levels of the signs it rules), ×1 with none.
 */
export function rulerMultiplier(zodiac: GameState['zodiac'], planet: Planet): number {
  const levels = SIGNS.reduce((n, s) => (s.ruler === planet ? n + (zodiac[s.name] ?? 0) : n), 0);
  return TUNING.zodiac.rulerMultiplier ** levels;
}
