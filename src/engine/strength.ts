/**
 * Strength's rules (spec 05, Engine): what a level of each kind multiplies
 * and what the next costs. Imports only `TUNING`, the shells, the options, the blessings and the state's types, so
 * `play`, the hive's readouts and the buying rules all read strength through
 * the one rule; the allowance also reads the planets' options. Pure.
 */
import { TUNING } from './tuning';
import type { Shell } from './shells';
import { optionsHeld } from './options';
import { rateFactor, type Blessed } from './blessings';
import type { GameState, Strength, StrengthKind } from './state';

/** What `strength`'s levels of `kind` multiply their effect by: `factor^level`. */
export const strengthFactor = (strength: Strength, kind: StrengthKind): number => TUNING.strength[kind].factor ** strength.levels[kind];

/** The honey the next level of `kind` costs on `shell`, rounded to whole honey: `price × growth^level` × the shell's prices; a kind with a `first` sells its first level for that on every shell (#321), and each after it for `price × growth^(level − 1)` × the shell's prices. */
export const levelPrice = (shell: Shell, strength: Strength, kind: StrengthKind): number => {
  const { first, price, growth } = TUNING.strength[kind];
  const level = strength.levels[kind];
  if (first === undefined) return Math.round(price * growth ** level * shell.prices);
  return level === 0 ? Math.round(first) : Math.round(price * growth ** (level - 1) * shell.prices);
};

/** Each soldier's strike per second with `strength`'s stingers (the hive's own unless given): `strike.perSoldier × factor^level`, × ♂'s blessing and Triplex's. */
export const strikePerSoldier = (state: Pick<GameState, 'strength'> & Blessed, strength: Strength = state.strength): number =>
  TUNING.strike.perSoldier * strengthFactor(strength, 'stingers') * rateFactor(state, 'Mars');

/** What the hive's held ground's recovery is multiplied by, before a fort's: `strength`'s wax (the hive's own unless given) × ♄'s blessing and Votum's. */
export const holdingFactor = (state: Pick<GameState, 'strength'> & Blessed, strength: Strength = state.strength): number => strengthFactor(strength, 'wax') * rateFactor(state, 'Saturn');

/** The honey the next allowance point costs on `shell`: `price × growth^bought` × the shell's prices, rounded to whole honey. */
export const pointPrice = (shell: Shell, strength: Strength): number => Math.round(TUNING.strength.point.price * TUNING.strength.point.growth ** strength.points * shell.prices);

/** The allowance (spec 07, Settled): one budget, its base (`TUNING.allowance`) plus each point bought plus the points the planets grant. */
export const allowanceTotal = (state: Pick<GameState, 'strength' | 'planetTime'>): number => TUNING.allowance + state.strength.points + optionsHeld(state).allowance;
