/**
 * Zodiac auto-buy (07-citrinitas.md, Automation): in an arc whose rules have
 * `autoBuy`, honey credited is spent on sign levels at once, cheapest first.
 * The pace runner's sign buying is the same rule (`buyCheapest`). Pure.
 */
import { gte, type Num } from './num';
import { arcOf, arcRules } from './arc';
import { buySign, signCost, signOpen, SIGNS } from './zodiac';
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
  buyCheapestWhileAffordable(state, (s) => cheapestOpenSigns(s).map((c) => ({ item: c.sign, cost: c.cost })), buySign);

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
