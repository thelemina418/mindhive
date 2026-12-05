/**
 * Zodiac auto-buy (07-citrinitas.md, Automation): in an arc whose rules have
 * `autoBuy`, honey credited is spent on element levels and open signs at
 * once, cheapest first, until auto-buy's best-for-its-price rule (#209)
 * replaces this one. The pace runner's buying is the same rule
 * (`buyCheapest`). Pure.
 */
import { add, div, gte, log10, lte, mul, pow, sub, toNumber, ZERO, type Num } from './num';
import { TUNING } from './tuning';
import { arcOf, arcRules } from './arc';
import { buyElement, ELEMENT_LEVELS, elementCost, isElementLevel } from './elements';
import { buySign, signCost, signOpen, SIGNS } from './zodiac';
import { buyDecan, decanCost, decanLevel, DECANS } from './decans';
import type { Decan, GameState, LevelledQi, Sign } from './state';

/** The element levels, cheapest next level first (`ELEMENT_LEVELS` order on a tie, as Array.sort is stable), each with that cost. */
export const cheapestElementLevels = (state: GameState): { element: LevelledQi; cost: Num }[] =>
  ELEMENT_LEVELS.map((element) => ({ element, cost: elementCost(state, element) })).sort((a, b) => a.cost.cmp(b.cost));

/**
 * A kind of level bought cheapest first: the levels on offer now, in the
 * order that wins a tie, each with its next level's cost and the factor each
 * further level's cost grows by; how one level is bought (refused as the
 * player's buy is: the very same state); and how bulk counts are added.
 */
interface Levels<T> {
  readonly offers: (state: GameState) => readonly Offer<T>[];
  readonly buyOne: (state: GameState, item: T) => GameState;
  readonly added: (state: GameState, counts: readonly { item: T; count: number }[]) => GameState;
}

/** An item on offer: its next level's cost, and the factor each further level's cost grows by. */
interface Offer<T> {
  readonly item: T;
  readonly cost: Num;
  readonly growth: number;
}

/**
 * The element levels, `ELEMENT_LEVELS` order on a tie, each costing more by
 * `TUNING.elements.costGrowth`, then the open signs with a cost (#207), zodiac
 * order on a tie, each by `TUNING.zodiac.costGrowth`.
 */
const ZODIAC_OFFERS: Levels<LevelledQi | Sign> = {
  offers: (s) => [
    ...ELEMENT_LEVELS.map((element) => ({ item: element, cost: elementCost(s, element), growth: TUNING.elements.costGrowth })),
    ...SIGNS.flatMap(({ name }) => {
      const cost = signOpen(s, name) ? signCost(s, name) : null;
      return cost === null ? [] : [{ item: name, cost, growth: TUNING.zodiac.costGrowth }];
    }),
  ],
  buyOne: (s, item) => (isElementLevel(item) ? buyElement(s, item) : buySign(s, item)),
  added: (s, counts) => {
    const elements = { ...s.elements };
    const zodiac = { ...s.zodiac };
    for (const { item, count } of counts) {
      if (isElementLevel(item)) elements[item] = (elements[item] ?? 0) + count;
      else zodiac[item] = (zodiac[item] ?? 0) + count;
    }
    return { ...s, elements, zodiac };
  },
};

/** The decan levels: the revealed decans, DECANS order on a tie. */
const DECAN_LEVELS: Levels<Decan> = {
  offers: (s) =>
    DECANS.filter((d) => s.revealedDecans.includes(d.decan)).map((d) => ({ item: d.decan, cost: decanCost(s, d.decan), growth: TUNING.decans[d.decan].growth })),
  buyOne: (s, decan) => buyDecan(s, decan),
  added: (s, counts) => {
    const decans = { ...s.decans };
    for (const { item, count } of counts) decans[item] = decanLevel(s.decans, item) + count;
    return { ...s, decans };
  },
};

/**
 * Buys `levels` cheapest first until none is affordable: in bulk first
 * (`bulkBought`), then one level at a time. Refused outside tending or with
 * an honesty report owed: the very same state comes back, as it does with
 * nothing affordable. Auto-buy runs inside a transition, so it asks this
 * itself rather than `permits`.
 */
const buyCheapestOf = <T>(state: GameState, levels: Levels<T>): GameState =>
  state.session.mode !== 'tending' || state.honesty ? state : buyCheapestWhileAffordable(bulkBought(state, levels), levels.offers, levels.buyOne);

/**
 * Buys element levels and open signs one at a time, each the one whose next
 * level costs least (element levels in `ELEMENT_LEVELS` order, then signs in
 * zodiac order, on a tie), until none is affordable. Never decans or the
 * Queen row. Refused as `buyCheapestOf` is.
 */
export const buyCheapest = (state: GameState): GameState => buyCheapestOf(state, ZODIAC_OFFERS);

/**
 * The same rule for the revealed decans (the `buyCheapestDecans` action, the
 * pace players' decan buying, #62): the decan whose next level costs least,
 * DECANS order on a tie, until none is affordable. Refused as `buyCheapestOf` is.
 */
export const buyCheapestDecans = (state: GameState): GameState => buyCheapestOf(state, DECAN_LEVELS);

/** Honey at least this many times the cheapest next level's cost is first bought in bulk: one at a time it would be thousands of levels. */
const BULK_FROM_COST_MULTIPLE = 1e30;

/**
 * Multiplicatio's honey (#54), past e308, would take one-at-a-time buying a
 * level per step for thousands of steps. Cheapest first, one at a time, buys
 * every level in order of cost, so the levels it buys first are all those
 * costing under some price: this finds, for `offers`, every level under the
 * highest price whose levels together take no more than half of `honey`,
 * leaving the rest to the one-at-a-time rule. Null when `honey` is under
 * `BULK_FROM_COST_MULTIPLE` times the cheapest cost, or a count would not be finite.
 */
function bulkLevels<T>(honey: Num, offers: readonly Offer<T>[]): { counts: { item: T; count: number }[]; spent: Num } | null {
  const sorted = [...offers].sort((a, b) => a.cost.cmp(b.cost));
  const cheapest = sorted[0];
  if (!cheapest || !gte(honey, mul(cheapest.cost, BULK_FROM_COST_MULTIPLE))) return null;
  /** Each item's levels costing under `10^logPrice` honey a level, and what they cost together. */
  const levelsUnder = (logPrice: Num) =>
    sorted.map(({ item, cost, growth: g }) => {
      const count = Math.max(0, Math.ceil(toNumber(div(sub(logPrice, log10(cost)), Math.log10(g))) - 1e-9));
      return { item, count, cost: count > 0 ? div(mul(cost, sub(pow(g, count), 1)), g - 1) : ZERO };
    });
  const costUnder = (logPrice: Num) => levelsUnder(logPrice).reduce((sum, b) => add(sum, b.cost), ZERO);
  const budget = div(honey, 2);
  // The highest such price, in log10, to well within a level.
  let lo = log10(cheapest.cost);
  let hi = log10(honey);
  for (let i = 0; i < 64 && lte(0.01, toNumber(sub(hi, lo))); i++) {
    const mid = div(add(lo, hi), 2);
    if (lte(costUnder(mid), budget)) lo = mid;
    else hi = mid;
  }
  const counts = levelsUnder(lo);
  if (counts.some((b) => !Number.isFinite(b.count))) return null;
  return { counts: counts.map(({ item, count }) => ({ item, count })), spent: costUnder(lo) };
}

/** `levels`' bulk phase (`bulkLevels`): the very same state with honey under the bulk threshold. */
function bulkBought<T>(state: GameState, levels: Levels<T>): GameState {
  const bulk = bulkLevels(state.honey, levels.offers(state));
  if (!bulk) return state;
  return levels.added({ ...state, honey: sub(state.honey, bulk.spent) }, bulk.counts);
}

/**
 * Buys one level at a time of the cheapest of `offered(s)`, the first on a tie,
 * re-reading the offer after each, until the cheapest is not affordable or
 * `buy` refuses it (the very same state back).
 */
function buyCheapestWhileAffordable<T>(
  state: GameState,
  offered: (s: GameState) => readonly { readonly item: T; readonly cost: Num }[],
  buy: (s: GameState, item: T) => GameState,
): GameState {
  let s = state;
  for (;;) {
    // Strictly cheaper replaces, so ties keep the offer's order.
    const cheapest = offered(s).reduce<{ item: T; cost: Num } | null>((a, o) => (a === null || o.cost.lt(a.cost) ? o : a), null);
    if (!cheapest || !gte(s.honey, cheapest.cost)) return s;
    const next = buy(s, cheapest.item);
    if (next === s) return s;
    s = next;
  }
}

/**
 * Auto-buy, run when honey is credited (a visible session's end, a
 * breather's end, a report answered Working): `buyCheapest` in an arc whose
 * rules have `autoBuy`, with the player's toggle on. Otherwise the very same state.
 */
export const autoBuy = (state: GameState): GameState =>
  arcRules(arcOf(state)).autoBuy && state.autoBuy ? buyCheapest(state) : state;
