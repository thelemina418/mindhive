/**
 * Strength's rules (spec 05, Engine): what a level of each kind multiplies
 * and what the next costs. Imports only `TUNING` and the state's types, so
 * `play`, the hive's readouts and the buying rules all read strength through
 * the one rule. Pure.
 */
import { TUNING } from './tuning';
import type { Strength, StrengthKind } from './state';

/** What `strength`'s levels of `kind` multiply their effect by: `factor^level`. */
export const strengthFactor = (strength: Strength, kind: StrengthKind): number => TUNING.strength[kind].factor ** strength.levels[kind];

/** The honey the next level of `kind` costs: `price × growth^level`, rounded to whole honey. */
export const levelPrice = (strength: Strength, kind: StrengthKind): number => {
  const { price, growth } = TUNING.strength[kind];
  return Math.round(price * growth ** strength.levels[kind]);
};

/** Each soldier's strike per second with `strength`'s stingers: `strike.perSoldier × factor^level`. */
export const strikePerSoldier = (strength: Strength): number => TUNING.strike.perSoldier * strengthFactor(strength, 'stingers');
