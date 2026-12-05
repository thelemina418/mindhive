/**
 * A purchase's gain (#201): the honey/s one more level of something bought
 * with honey would add in a focus session, on the layout as it stands. The
 * one measure every purchase's preview reads, and the one auto-buy weighs
 * against price (#209). Pure, and memoised per layout and levels.
 *
 * To add a kind of purchase: a `Purchase` case, its key in `purchaseKey`,
 * and its level raised in `purchased`.
 */
import { sub, type Num } from './num';
import { focusHoney } from './breakdown';
import { hiveRates, type HiveRates } from './routing';
import { decanLevel } from './decans';
import type { Decan, GameState, LevelledQi, Sign } from './state';

/** One level of something bought with honey: an element level (spec 19), a sign or a decan. */
export type Purchase =
  | { readonly kind: 'element'; readonly element: LevelledQi }
  | { readonly kind: 'sign'; readonly sign: Sign }
  | { readonly kind: 'decan'; readonly decan: Decan };

/** A purchase's key in the memo. */
const purchaseKey = (p: Purchase): string => (p.kind === 'element' ? `element:${p.element}` : p.kind === 'sign' ? `sign:${p.sign}` : `decan:${p.decan}`);

/**
 * `state` with one more level of `purchase`, its honey untouched: what the
 * levels would be, whether or not honey covers it or it may be bought now.
 */
export function purchased(state: GameState, purchase: Purchase): GameState {
  switch (purchase.kind) {
    case 'element':
      return { ...state, elements: { ...state.elements, [purchase.element]: (state.elements[purchase.element] ?? 0) + 1 } };
    case 'sign':
      return { ...state, zodiac: { ...state.zodiac, [purchase.sign]: (state.zodiac[purchase.sign] ?? 0) + 1 } };
    case 'decan':
      return { ...state, decans: { ...state.decans, [purchase.decan]: decanLevel(state.decans, purchase.decan) + 1 } };
  }
}

/** Gains per focus rates (one per hive and levels), then per purchase. */
const memo = new WeakMap<HiveRates, Map<string, Num>>();

/**
 * The honey/s in a focus session that one more level of `purchase` would add
 * to `state`'s layout (`focusHoney`), whatever mode the hive is in, whether
 * or not the honey covers it: zero when it would add nothing here. Each
 * purchase routes the layout once (about 6 ms in a Citrinitas hive), then
 * reads back from the memo while the hive and its levels stand.
 */
export function purchaseGain(state: GameState, purchase: Purchase): Num {
  const rates = hiveRates(state, 'focus');
  let byPurchase = memo.get(rates);
  if (!byPurchase) memo.set(rates, (byPurchase = new Map()));
  const key = purchaseKey(purchase);
  const known = byPurchase.get(key);
  if (known) return known;
  const gain = sub(focusHoney(purchased(state, purchase)), focusHoney(state));
  byPurchase.set(key, gain);
  return gain;
}
