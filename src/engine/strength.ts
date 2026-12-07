/**
 * Strength's rules (spec 05, Engine): what a level of each kind multiplies
 * and what the next costs. Imports only `TUNING`, the shells and the state's types, so
 * `play`, the hive's readouts and the buying rules all read strength through
 * the one rule. Pure.
 */
import { TUNING } from './tuning';
import type { Shell } from './shells';
import type { Strength, StrengthKind } from './state';

/** What `strength`'s levels of `kind` multiply their effect by: `factor^level`. */
export const strengthFactor = (strength: Strength, kind: StrengthKind): number => TUNING.strength[kind].factor ** strength.levels[kind];

/** The honey the next level of `kind` costs on `shell`: `price × growth^level` × the shell's prices, rounded to whole honey. */
export const levelPrice = (shell: Shell, strength: Strength, kind: StrengthKind): number => {
  const { price, growth } = TUNING.strength[kind];
  return Math.round(price * growth ** strength.levels[kind] * shell.prices);
};

/** Each soldier's strike per second with `strength`'s stingers: `strike.perSoldier × factor^level`. */
export const strikePerSoldier = (strength: Strength): number => TUNING.strike.perSoldier * strengthFactor(strength, 'stingers');

/** The honey the next allowance point costs on `shell`: `price × growth^bought` × the shell's prices, rounded to whole honey. */
export const pointPrice = (shell: Shell, strength: Strength): number => Math.round(TUNING.strength.point.price * TUNING.strength.point.growth ** strength.points * shell.prices);

/** The allowance with `strength`'s bought points: the base (`TUNING.allowance`) plus each point bought. */
export const allowanceTotal = (strength: Strength): number => TUNING.allowance + strength.points;
