/**
 * Buying strength (spec 05, Engine): which purchases are on sale, whether one
 * may be bought now, the state once it is, the strength panel's readout and
 * when the panel shows. Prices and factors are `strength.ts`'s, so the panel,
 * `play` and the pace runner share one rule. Pure.
 */
import { gte, sub } from './num';
import { levelPrice, strikePerSoldier } from './strength';
import { castes } from './hive';
import { TUNING } from './tuning';
import type { GameState, Strength, StrengthKind } from './state';

/** The kinds a level may be bought of, in the panel's order. */
export const ON_SALE = ['stingers'] as const satisfies readonly StrengthKind[];

/** A kind on sale. */
export type OnSale = (typeof ON_SALE)[number];

const onSale = (kind: StrengthKind): kind is OnSale => (ON_SALE as readonly StrengthKind[]).includes(kind);

/** What a kind's level does, as the readout reads it: its name, the effect it multiplies, and that effect's measure with a given strength. */
interface Effect {
  readonly name: string;
  readonly effect: string;
  readonly measure: (state: GameState, strength: Strength) => number;
}

const EFFECTS: { readonly [K in OnSale]: Effect } = {
  // The soldiers' strike per second: what lands on the front whenever anything there is struck.
  stingers: { name: 'Stingers', effect: 'strike', measure: (s, strength) => castes(s.hive.brood, s.hive.soldierBrood).soldiers * strikePerSoldier(strength) },
};

/** Whether a level of `kind` may be bought: on sale, and the honey covers its price. */
export const mayBuyLevel = (state: GameState, kind: StrengthKind): boolean => onSale(kind) && gte(state.honey, levelPrice(state.strength, kind));

/** `strength` with one more level of `kind`. */
const raised = (strength: Strength, kind: StrengthKind): Strength => ({ ...strength, levels: { ...strength.levels, [kind]: strength.levels[kind] + 1 } });

/** `state` with the next level of `kind` paid for and held. */
export const buyLevel = (state: GameState, kind: StrengthKind): GameState => ({
  ...state,
  honey: sub(state.honey, levelPrice(state.strength, kind)),
  strength: raised(state.strength, kind),
});

/**
 * One kind's next level as the panel reads it (`Stingers · 3 · strike ×1.5 ·
 * 21 → 32/s`): the level held, the factor a level multiplies by, the effect
 * now and with the next level, its price in honey, and whether the honey
 * covers it.
 */
export interface LevelReadout {
  readonly kind: OnSale;
  readonly name: string;
  readonly level: number;
  readonly effect: string;
  readonly factor: number;
  readonly before: number;
  readonly after: number;
  readonly price: number;
  readonly affordable: boolean;
}

/** The strength panel's readout: each kind on sale, in order. */
export interface StrengthReadout {
  readonly kinds: readonly LevelReadout[];
}

/** Every number the strength panel shows (spec 05, Engine). */
export function strengthReadout(state: GameState): StrengthReadout {
  const { strength } = state;
  const kinds = ON_SALE.map((kind): LevelReadout => {
    const { name, effect, measure } = EFFECTS[kind];
    return {
      kind,
      name,
      level: strength.levels[kind],
      effect,
      factor: TUNING.strength[kind].factor,
      before: measure(state, strength),
      after: measure(state, raised(strength, kind)),
      price: levelPrice(strength, kind),
      affordable: gte(state.honey, levelPrice(strength, kind)),
    };
  });
  return { kinds };
}

/** Whether anything has been bought: a level of any kind, or a point. */
const bought = (strength: Strength): boolean => strength.points > 0 || Object.values(strength.levels).some((n) => n > 0);

/** Whether the strength panel is disclosed (spec 05, Settled): the honey covers the cheapest purchase, or anything has been bought. Derived: no flag. */
export const showsStrength = (state: GameState): boolean =>
  bought(state.strength) || gte(state.honey, Math.min(...ON_SALE.map((kind) => levelPrice(state.strength, kind))));
