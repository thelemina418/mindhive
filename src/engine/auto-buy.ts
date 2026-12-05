/**
 * Zodiac auto-buy (07-citrinitas.md, Automation): in an arc whose rules have
 * `autoBuy`, honey credited is spent on element levels and open signs at
 * once, each level the one adding the most honey/s for its price on the
 * layout as it stands (`buyBest`, #209). The pace players still buy
 * cheapest first (`buyCheapest`) until #192 re-derives their rule. Pure.
 */
import { add, div, gte, log10, lte, mul, pow, sub, toNumber, ZERO, type Num } from './num';
import { TUNING } from './tuning';
import { arcOf, arcRules } from './arc';
import { purchased } from './purchase-gain';
import { hiveRates } from './routing';
import { buyElement, ELEMENT_LEVELS, elementCost, elementWorth, isElementLevel, levelFor } from './elements';
import { buySign, signCost, signOpen, SIGNS } from './zodiac';
import type { ElementLevels, GameState, LevelledQi, Sign } from './state';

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
 * zodiac order, on a tie), until none is affordable. Never the Queen row. Refused as `buyCheapestOf` is.
 * The pace players' `buy-cheapest-affordable` move, until #192 re-derives it; auto-buy is `buyBest` (#209).
 */
export const buyCheapest = (state: GameState): GameState => buyCheapestOf(state, ZODIAC_OFFERS);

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

/** The element levels routed with: none, so every qi is worth ×1 at the Heart and the routing holds for any levels. */
const UNLEVELLED: ElementLevels = {};

/** Honey/s in focus with no element levels, by the element level its qi takes at the Heart (null: Spirit, which takes none). */
type ByLevel = ReadonlyMap<LevelledQi | null, Num>;

/** `state`'s focus honey/s with no element levels, by level (`ByLevel`): each walk's honey, by the tint it arrives with. */
function byLevel(state: GameState): ByLevel {
  const out = new Map<LevelledQi | null, Num>();
  for (const { tint, made } of hiveRates({ ...state, elements: UNLEVELLED }, 'focus').walks) {
    const level = levelFor(tint);
    out.set(level, add(out.get(level) ?? ZERO, made));
  }
  return out;
}

/** Focus honey/s at `elements` from `ByLevel`: each level's honey times what that level makes its qi worth (`elementWorth`). */
const honeyAt = (by: ByLevel, elements: ElementLevels): Num =>
  [...by].reduce((sum, [level, made]) => add(sum, level === null ? made : mul(made, elementWorth(elements, level === 'Raw' ? null : level))), ZERO);

/** A zodiac offer with the honey/s its next level adds. */
type Weighed = Offer<LevelledQi | Sign> & { readonly gain: Num };

/**
 * Weighs `ZODIAC_OFFERS` for one `buyBest`: those that add honey/s, each
 * with its gain as `purchaseGain` gives it (#201). An element level acts
 * only on what qi is worth at the Heart (`elementWorth`), so the layout is
 * routed with none, once per sign levels and once more per open sign's next
 * level: buying an element level routes nothing, and buying a sign routes
 * the open signs again. `purchaseGain` would route every offer per level.
 */
function weigher(): (state: GameState) => Weighed[] {
  const bySigns = new WeakMap<GameState['zodiac'], { base: ByLevel; raised: Map<Sign, ByLevel> }>();
  return (state) => {
    let known = bySigns.get(state.zodiac);
    if (!known) bySigns.set(state.zodiac, (known = { base: byLevel(state), raised: new Map() }));
    const { base, raised } = known;
    const honey = honeyAt(base, state.elements);
    return ZODIAC_OFFERS.offers(state).flatMap((o) => {
      const { item } = o;
      let gain: Num;
      if (isElementLevel(item)) gain = mul(base.get(item) ?? ZERO, TUNING.elements.bonus[item]);
      else {
        let by = raised.get(item);
        if (!by) raised.set(item, (by = byLevel(purchased(state, { kind: 'sign', sign: item }))));
        gain = sub(honeyAt(by, state.elements), honey);
      }
      return gain.gt(0) ? [{ ...o, gain }] : [];
    });
  };
}

/**
 * Buys element levels and open signs one at a time (#209, ADR 0015), each
 * the affordable one whose next level adds the most honey/s in a focus
 * session per honey (its `purchaseGain` over its cost) on the layout as it
 * stands after the last, the first in `ZODIAC_OFFERS` order on a tie, until
 * none that adds honey/s is affordable: a level that adds nothing here is
 * never bought. Holding at least `BULK_FROM_COST_MULTIPLE` times the
 * cheapest such level's cost, it first buys those levels in bulk, cheapest
 * first (`bulkLevels`), as weighing them one at a time would take thousands
 * of steps. Refused as `buyCheapestOf` is. Never the Queen row.
 */
export function buyBest(state: GameState): GameState {
  if (state.session.mode !== 'tending' || state.honesty) return state;
  const weighed = weigher();
  const bulk = bulkLevels(state.honey, weighed(state));
  let s = bulk ? ZODIAC_OFFERS.added({ ...state, honey: sub(state.honey, bulk.spent) }, bulk.counts) : state;
  for (;;) {
    // Strictly better replaces, so ties keep the offer's order.
    let best: { item: LevelledQi | Sign; perHoney: Num } | null = null;
    for (const o of weighed(s)) {
      if (!gte(s.honey, o.cost)) continue;
      const perHoney = div(o.gain, o.cost);
      if (best === null || perHoney.gt(best.perHoney)) best = { item: o.item, perHoney };
    }
    if (!best) return s;
    const next = ZODIAC_OFFERS.buyOne(s, best.item);
    if (next === s) return s;
    s = next;
  }
}

/**
 * Auto-buy, run when honey is credited (a visible session's end, a
 * breather's end, a report answered Working): `buyBest` in an arc whose
 * rules have `autoBuy`, with the player's toggle on. Otherwise the very same state.
 */
export const autoBuy = (state: GameState): GameState =>
  arcRules(arcOf(state)).autoBuy && state.autoBuy ? buyBest(state) : state;
