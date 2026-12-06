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

/** The honey the next allowance point costs: `price × growth^bought`, rounded to whole honey. */
export const pointPrice = (strength: Strength): number => Math.round(TUNING.strength.point.price * TUNING.strength.point.growth ** strength.points);

/** The allowance with `strength`'s bought points: the base (`TUNING.allowance`) plus each point bought. */
export const allowanceTotal = (strength: Strength): number => TUNING.allowance + strength.points;
