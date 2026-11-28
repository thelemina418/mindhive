/**
 * Zodiac auto-buy (07-citrinitas.md, Automation): in an arc whose rules have
 * `autoBuy`, honey credited is spent on sign levels at once, cheapest first.
 * The pace runner's sign buying is the same rule (`buyCheapest`). Pure.
 */
import { add, div, gte, log10, lte, mul, pow, sub, toNumber, ZERO, type Num } from './num';
import { TUNING } from './tuning';
import { arcOf, arcRules } from './arc';
import { buySign, signCost, signOpen, SIGNS } from './zodiac';
import { decanCost, decanLevel, DECANS } from './decans';
import type { GameState, Sign } from './state';

/**
 * The open signs, cheapest next level first (zodiac order on a tie, as
 * Array.sort is stable), each with that cost; a sign with no cost is left out.
 */
export function cheapestOpenSigns(state: GameState): { sign: Sign; cost: Num }[] {
  return SIGNS.filter((s) => signOpen(state, s.name))
    .map((s) => ({ sign: s.name, cost: signCost(state, s.name) }))
    .filter((c): c is { sign: Sign; cost: Num } => c.cost !== null)
    .sort((a, b) => a.cost.cmp(b.cost));
}

/**
 * Buys sign levels one at a time, each the open sign whose next level costs
 * least (zodiac order on a tie), until none is affordable. Only signs: never
 * decans or the Queen row. Refused as `buySign` is, outside tending or with an
 * honesty report owed: the very same state comes back, as it does with
 * nothing affordable.
 */
export const buyCheapest = (state: GameState): GameState =>
  buyCheapestWhileAffordable(bulkBought(state), (s) => cheapestOpenSigns(s).map((c) => ({ item: c.sign, cost: c.cost })), buySign);

/** Honey this many times the cheapest level's cost is bought in bulk first: one at a time it would be thousands of levels. */
const BULK_FROM = 1e30;

/** An item on offer for the bulk buy: its next level's cost, and the factor each further level's cost grows by. */
interface Offer<T> {
  readonly item: T;
  readonly cost: Num;
  readonly growth: number;
}

/**
 * Multiplicatio's honey (#54), past e308, would take one-at-a-time buying a
 * level per step for thousands of steps. Cheapest first, one at a time, buys
 * every level in order of cost, so the levels it buys first are all those
 * below some cost: this finds, for `offers` (cheapest first), every level
 * below the highest cost whose levels together take no more than half of
 * `honey`, leaving the rest to the one-at-a-time rule. Null when `honey` is
 * under `BULK_FROM` times the cheapest cost, or a count would not be finite.
 */
function bulkLevels<T>(honey: Num, offers: readonly Offer<T>[]): { counts: { item: T; count: number }[]; spent: Num } | null {
  const cheapest = offers[0];
  if (!cheapest || !gte(honey, mul(cheapest.cost, BULK_FROM))) return null;
  /** Each item's levels below `10^t` honey a level, and their cost together. */
  const below = (t: Num) =>
    offers.map(({ item, cost, growth: g }) => {
      const count = Math.max(0, Math.ceil(toNumber(div(sub(t, log10(cost)), Math.log10(g))) - 1e-9));
      return { item, count, cost: count > 0 ? div(mul(cost, sub(pow(g, count), 1)), g - 1) : ZERO };
    });
  const total = (t: Num) => below(t).reduce((sum, b) => add(sum, b.cost), ZERO);
  const budget = div(honey, 2);
  // The highest such cost, in log10, to well within a level.
  let lo = log10(cheapest.cost);
  let hi = log10(honey);
  for (let i = 0; i < 64 && lte(0.01, toNumber(sub(hi, lo))); i++) {
    const mid = div(add(lo, hi), 2);
    if (lte(total(mid), budget)) lo = mid;
    else hi = mid;
  }
  const counts = below(lo);
  if (counts.some((b) => !Number.isFinite(b.count))) return null;
  return { counts: counts.map(({ item, count }) => ({ item, count })), spent: total(lo) };
}

/** The sign buy's bulk phase (`bulkLevels`), every sign's costs growing by `TUNING.zodiac.costGrowth`. Refused as `buySign` is: the very same state. */
function bulkBought(state: GameState): GameState {
  if (state.session.mode !== 'tending' || state.honesty) return state;
  const offers = cheapestOpenSigns(state).map(({ sign, cost }) => ({ item: sign, cost, growth: TUNING.zodiac.costGrowth }));
  const bulk = bulkLevels(state.honey, offers);
  if (!bulk) return state;
  const zodiac = { ...state.zodiac };
  for (const { item, count } of bulk.counts) zodiac[item] = (zodiac[item] ?? 0) + count;
  return { ...state, honey: sub(state.honey, bulk.spent), zodiac };
}

/**
 * The same bulk phase for the revealed decans (#62), for the pace players'
 * cheapest-first decan buying, which goes on one level at a time after it:
 * with Multiplicatio's honey, it too would buy thousands of levels one at a
 * time in every hive. Refused as `buyDecan` is, outside tending or with a
 * report owed: the very same state, as with honey under the bulk threshold.
 */
export function bulkBoughtDecans(state: GameState): GameState {
  if (state.session.mode !== 'tending' || state.honesty) return state;
  const offers = DECANS.filter((d) => state.revealedDecans.includes(d.decan))
    .map((d) => ({ item: d.decan, cost: decanCost(state, d.decan), growth: TUNING.decans[d.decan].growth }))
    .sort((a, b) => a.cost.cmp(b.cost));
  const bulk = bulkLevels(state.honey, offers);
  if (!bulk) return state;
  const decans = { ...state.decans };
  for (const { item, count } of bulk.counts) decans[item] = decanLevel(state.decans, item) + count;
  return { ...state, honey: sub(state.honey, bulk.spent), decans };
}

/**
 * Buys one level at a time of the cheapest of `offered(s)`, the first on a tie,
 * re-reading the offer after each, until the cheapest is not affordable or
 * `buy` refuses it (the very same state back). Shared by the zodiac
 * auto-buy and the pace players' decan buying.
 */
export function buyCheapestWhileAffordable<T>(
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
