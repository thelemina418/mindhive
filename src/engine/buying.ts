/**
 * Buying strength (spec 05, Engine): which purchases are on sale, whether one
 * may be bought now, the state once it is, the strength panel's readout and
 * when the panel shows. Prices and factors are `strength.ts`'s, so the panel,
 * `play` and the pace runner share one rule. Pure.
 */
import { gte, sub } from './num';
import { levelPrice, pointPrice, strengthFactor, strikePerSoldier } from './strength';
import { castes, hatchRate, recoveryOn } from './hive';
import { hiveFront } from './front';
import { TUNING } from './tuning';
import type { GameState, Strength, StrengthKind } from './state';

/** The kinds a level may be bought of, in the panel's order. */
export const ON_SALE = ['brood', 'stingers', 'wax'] as const satisfies readonly StrengthKind[];

/** A kind on sale. */
export type OnSale = (typeof ON_SALE)[number];

const onSale = (kind: StrengthKind): kind is OnSale => (ON_SALE as readonly StrengthKind[]).includes(kind);

/** The time a readout's rate is counted over: a second, or (for a rate too slow to read a second at a time) a minute. */
export type Per = 's' | 'min';

/** What a kind's level does, as the readout reads it: its name, the effect it multiplies, and that effect's measure per `unit` with a given strength. */
interface Effect {
  readonly name: string;
  readonly effect: string;
  readonly unit: Per;
  readonly measure: (state: GameState, strength: Strength) => number;
}

/** The hive's recovery per second on its front cell that recovers least, with `strength`: on a hive with no front, the guard's alone × the wax. */
function leastRecovery(state: GameState, strength: Strength): number {
  const front = hiveFront(state);
  return front.length > 0 ? Math.min(...front.map((key) => recoveryOn(state, key, strength))) : TUNING.recovery.hive * strengthFactor(strength, 'wax');
}

const EFFECTS: { readonly [K in OnSale]: Effect } = {
  // The brood's growth a minute on the ground held now: a second's is hundredths of a bee.
  brood: { name: 'Brood', effect: 'hatching', unit: 'min', measure: (s, strength) => 60 * hatchRate(Object.values(s.map.cells).filter((c) => c.side === 'hive').length, strength) },
  // The soldiers' strike per second: what lands on the front whenever anything there is struck.
  stingers: { name: 'Stingers', effect: 'strike', unit: 's', measure: (s, strength) => castes(s.hive.brood, s.hive.soldierBrood).soldiers * strikePerSoldier(strength) },
  // The hive's recovery per second on its front cell that recovers least (the guard's, with no front).
  wax: { name: 'Wax', effect: 'recovery', unit: 's', measure: (s, strength) => leastRecovery(s, strength) },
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

/** Whether an allowance point may be bought: the honey covers its price. */
export const mayBuyPoint = (state: GameState): boolean => gte(state.honey, pointPrice(state.strength));

/** `state` with the next allowance point paid for and added to the allowance. */
export const buyPoint = (state: GameState): GameState => ({
  ...state,
  honey: sub(state.honey, pointPrice(state.strength)),
  strength: { ...state.strength, points: state.strength.points + 1 },
});

/**
 * One kind's next level as the panel reads it (`Stingers · 3 · strike ×1.5 ·
 * 21 → 32/s`): the level held, the factor a level multiplies by, the effect
 * now and with the next level (per `unit`), its price in honey, and whether the honey
 * covers it.
 */
export interface LevelReadout {
  readonly kind: OnSale;
  readonly name: string;
  readonly level: number;
  readonly effect: string;
  readonly factor: number;
  readonly unit: Per;
  readonly before: number;
  readonly after: number;
  readonly price: number;
  readonly affordable: boolean;
}

/** The next allowance point as the build plan reads it: the points bought, its price in honey, and whether the honey covers it. */
export interface PointReadout {
  readonly bought: number;
  readonly price: number;
  readonly affordable: boolean;
}

/** The strength panel's readout: each kind on sale, in order, and the allowance point. */
export interface StrengthReadout {
  readonly kinds: readonly LevelReadout[];
  readonly point: PointReadout;
}

/** Every number the strength panel shows (spec 05, Engine). */
export function strengthReadout(state: GameState): StrengthReadout {
  const { strength } = state;
  const kinds = ON_SALE.map((kind): LevelReadout => {
    const { name, effect, unit, measure } = EFFECTS[kind];
    return {
      kind,
      name,
      level: strength.levels[kind],
      effect,
      factor: TUNING.strength[kind].factor,
      unit,
      before: measure(state, strength),
      after: measure(state, raised(strength, kind)),
      price: levelPrice(strength, kind),
      affordable: gte(state.honey, levelPrice(strength, kind)),
    };
  });
  const price = pointPrice(strength);
  return { kinds, point: { bought: strength.points, price, affordable: gte(state.honey, price) } };
}

/** Whether anything has been bought: a level of any kind, or a point. */
const bought = (strength: Strength): boolean => strength.points > 0 || Object.values(strength.levels).some((n) => n > 0);

/** Whether the strength panel is disclosed (spec 05, Settled): the honey covers the cheapest purchase (a level or the point), or anything has been bought. Derived: no flag. */
export const showsStrength = (state: GameState): boolean =>
  bought(state.strength) || gte(state.honey, Math.min(pointPrice(state.strength), ...ON_SALE.map((kind) => levelPrice(state.strength, kind))));
