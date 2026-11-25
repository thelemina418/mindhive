/**
 * Zodiac auto-buy (07-citrinitas.md, Automation): in an arc whose rules have
 * `autoBuy`, honey credited is spent on sign levels at once, cheapest first.
 * The pace runner's sign buying is the same rule (`buyCheapest`). Pure.
 */
import type { Num } from './num';
import { arcOf, arcRules } from './arc';
import { buySign, signAffordable, signCost, signOpen, SIGNS } from './zodiac';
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
export function buyCheapest(state: GameState): GameState {
  let s = state;
  for (;;) {
    const cheapest = cheapestOpenSigns(s)[0];
    if (!cheapest || !signAffordable(s, cheapest.sign)) return s;
    const next = buySign(s, cheapest.sign);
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
