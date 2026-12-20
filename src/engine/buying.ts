/**
 * Buying strength (spec 05, Engine): whether a purchase may be bought now, the state once it is, the strength panel's readout and
 * when the panel shows. Prices and factors are `strength.ts`'s, so the panel,
 * `play` and the pace runner share one rule. Pure.
 */
import { gte, sub } from './num';
import { factorAt, levelPrice, levelsCovered, levelsPrice, propolisPrice, waxPerWorker } from './strength';
import { buildersNow, hatchingNow, honeyRate, layingNow, strikePlanOf, warmth } from './hive';
import { layRate } from './husks';
import { swayOf } from './sway';
import { struckIn } from './strike';
import { shellOf } from './shells';
import { TUNING } from './tuning';
import { STRENGTH_KINDS, type GameState, type Strength, type StrengthKind } from './state';

/** The time a readout's rate is counted over: a second, or (for a rate too slow to read a second at a time) an hour. */
export type Per = 's' | 'h';

/** What a kind's level does, as the readout reads it: its name, the effect it multiplies, and that effect's measure per `unit` with a given strength. */
interface Effect {
  readonly name: string;
  readonly effect: string;
  readonly unit: Per;
  readonly measure: (state: GameState, strength: Strength) => number;
}

const EFFECTS: { readonly [K in StrengthKind]: Effect } = {
  // The honey the hive's posted workers make a second: what the ledger reads.
  foragers: { name: 'Foragers', effect: 'honey', unit: 's', measure: (s, strength) => honeyRate(s, strength).toNumber() },
  // The work the builders building up do a second, those with a cell to build.
  craft: { name: 'Craft', effect: 'building', unit: 's', measure: (s, strength) => buildersNow({ ...s, strength }).reduce((n, b) => n + b.rate, 0) },
  // The soldiers' strike per second on the front now, across its edges at the warmth they stand on (#341).
  stingers: { name: 'Stingers', effect: 'strike', unit: 's', measure: (s, strength) => Object.values(struckIn(strikePlanOf(s, strength))).reduce((n, x) => n + x, 0) },
  // The brood's growth in an hour, since a second's is thousandths of a bee and a minute's tenths.
  brood: { name: 'Brood', effect: 'hatching', unit: 'h', measure: (s, strength) => 3600 * hatchingNow(s, strength) },
  // The wax the hive's layers lay a second now, at the warmth of the cells they lay on (#344): none while every wall is full.
  waxProcessing: { name: 'Wax processing', effect: 'wax', unit: 's', measure: (s, strength) => layingNow(s).reduce((n, l) => n + layRate(l, warmth(s), waxPerWorker(s, strength), swayOf(s).laying), 0) },
};

/** The kinds the strength panel offers on the shell attempted: wax processing only where her heart sends husks (spec 04, The tended hive, Not settled: Disclosure). */
export const kindsOffered = (state: GameState): readonly StrengthKind[] => (shellOf(state).husks === null ? STRENGTH_KINDS.filter((k) => k !== 'waxProcessing') : STRENGTH_KINDS);

/** How many levels one buy asks for: a whole number from 1, or `'all'` the honey covers (spec 05, Made exact #343). */
export type Levels = number | 'all';

/** The panel's middle button: how many levels "several" is. */
export const SEVERAL = 5;

/** The levels of `kind` and their price that `levels` asks for now: null when it isn't a whole number from 1, or the honey doesn't cover them (for `'all'`, a single one). */
function asked(state: GameState, kind: StrengthKind, levels: Levels): { levels: number; price: number } | null {
  const shell = shellOf(state);
  if (levels === 'all') {
    const all = levelsCovered(shell, state.strength, kind, state.honey);
    return all.levels > 0 ? all : null;
  }
  if (!Number.isInteger(levels) || levels < 1) return null;
  const price = levelsPrice(shell, state.strength, kind, levels);
  return gte(state.honey, price) ? { levels, price } : null;
}

/** Whether `levels` levels of `kind` may be bought: a whole number from 1 the honey covers, or `'all'` while it covers one. */
export const mayBuyLevel = (state: GameState, kind: StrengthKind, levels: Levels = 1): boolean => kindsOffered(state).includes(kind) && asked(state, kind, levels) !== null;

/** `strength` with `count` more levels of `kind`. */
const raised = (strength: Strength, kind: StrengthKind, count = 1): Strength => ({ ...strength, levels: { ...strength.levels, [kind]: strength.levels[kind] + count } });

/** `state` with `levels` levels of `kind` paid for and held (`state` itself when they may not be bought). No buy reaches across kinds. */
export function buyLevel(state: GameState, kind: StrengthKind, levels: Levels = 1): GameState {
  const buy = mayBuyLevel(state, kind, levels) ? asked(state, kind, levels) : null;
  if (buy === null) return state;
  return { ...state, honey: sub(state.honey, buy.price), strength: raised(state.strength, kind, buy.levels) };
}

/** Whether an measure of propolis may be bought: the honey covers its price. */
export const mayBuyPropolis = (state: GameState): boolean => gte(state.honey, propolisPrice(shellOf(state), state.strength));

/** `state` with the next measure of propolis paid for and added to the propolis. */
export const buyPropolis = (state: GameState): GameState => ({
  ...state,
  honey: sub(state.honey, propolisPrice(shellOf(state), state.strength)),
  strength: { ...state.strength, propolis: state.strength.propolis + 1 },
});

/**
 * One kind's next level as the panel reads it (`Foragers · 0 · honey +5% ·
 * 0.6 → 0.63/s`): the level held, the share of the base a level adds, the
 * effect now and with the next level (per `unit`), its price in honey and
 * whether the honey covers it, the next `SEVERAL` levels' price, and all
 * the levels the honey covers and their price.
 */
export interface LevelReadout {
  readonly kind: StrengthKind;
  readonly name: string;
  readonly level: number;
  readonly effect: string;
  readonly adds: number;
  /** What the levels held multiply the rate by, and what the next level makes it (`factorAt`): `×1.10 → ×1.15`. */
  readonly factor: number;
  readonly nextFactor: number;
  readonly unit: Per;
  readonly before: number;
  readonly after: number;
  readonly price: number;
  readonly affordable: boolean;
  readonly five: number;
  readonly all: { readonly levels: number; readonly price: number };
}

/** The next measure of propolis as the buildings panel reads it: the points bought, its price in honey, and whether the honey covers it. */
export interface PropolisReadout {
  readonly bought: number;
  readonly price: number;
  readonly affordable: boolean;
}

/** The strength panel's readout: each kind offered (`kindsOffered`), in `STRENGTH_KINDS`' order, and the measure of propolis. */
export interface StrengthReadout {
  readonly kinds: readonly LevelReadout[];
  readonly propolis: PropolisReadout;
}

/** Every number the strength panel shows (spec 05, Engine). */
export function strengthReadout(state: GameState): StrengthReadout {
  const { strength } = state;
  const shell = shellOf(state);
  const kinds = kindsOffered(state).map((kind): LevelReadout => {
    const { name, effect, unit, measure } = EFFECTS[kind];
    const price = levelPrice(shell, strength, kind);
    return {
      kind,
      name,
      level: strength.levels[kind],
      effect,
      adds: TUNING.strength.adds,
      factor: factorAt(strength.levels[kind]),
      nextFactor: factorAt(strength.levels[kind] + 1),
      unit,
      before: measure(state, strength),
      after: measure(state, raised(strength, kind)),
      price,
      affordable: gte(state.honey, price),
      five: levelsPrice(shell, strength, kind, SEVERAL),
      all: levelsCovered(shell, strength, kind, state.honey),
    };
  });
  const price = propolisPrice(shell, strength);
  return { kinds, propolis: { bought: strength.propolis, price, affordable: gte(state.honey, price) } };
}

/** Whether any level has been bought. */
const bought = (strength: Strength): boolean => Object.values(strength.levels).some((n) => n > 0);

/** Whether the strength panel is disclosed (spec 05, Settled): the honey covers the cheapest level, or one has been bought. The measure of propolis is the buildings panel's (spec 04, The tended hive). Derived: no flag. */
export const showsStrength = (state: GameState): boolean =>
  bought(state.strength) || gte(state.honey, Math.min(...kindsOffered(state).map((kind) => levelPrice(shellOf(state), state.strength, kind))));
