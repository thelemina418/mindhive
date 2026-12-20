/**
 * Strength's rules (spec 05, Engine): what a level of each kind multiplies
 * and what the next costs. Imports only `TUNING`, `num`, the shells, the options, the blessings and the state's types, so
 * `play`, the hive's readouts and the buying rules all read strength through
 * the one rule; the propolis also reads the planets' options. Pure.
 */
import { TUNING } from './tuning';
import { PROPYLAIA_PLACE, type Shell } from './shells';
import { gte, type Num } from './num';
import { optionsHeld } from './options';
import { rateFactor, type Blessed } from './blessings';
import type { GameState, Strength, StrengthKind } from './state';

/** What `level` levels of a kind multiply the one rate it names by: `1 + adds × level`, a level adding the same share of the base each time. */
export const factorAt = (level: number): number => 1 + TUNING.strength.adds * level;

/** What `strength`'s levels of `kind` multiply the one rate it names by (`factorAt`). */
export const strengthFactor = (strength: Strength, kind: StrengthKind): number => factorAt(strength.levels[kind]);

/** A kind's first level on `shell`: Propylaia's or Lilith's own (`strength.first`), past her Lilith's × the shell's prices. */
const firstLevel = (shell: Shell): number => {
  const { first } = TUNING.strength;
  return first[shell.place - PROPYLAIA_PLACE] ?? first.at(-1)! * shell.prices;
};

/** The honey the level after `level` costs on `shell`: `first × growth^level`, rounded to whole honey. */
const priceAt = (shell: Shell, level: number): number => Math.round(firstLevel(shell) * TUNING.strength.growth ** level);

/** The honey the next level of `kind` costs on `shell`. Every kind has the same curve, each on its own level. */
export const levelPrice = (shell: Shell, strength: Strength, kind: StrengthKind): number => priceAt(shell, strength.levels[kind]);

/** The honey the next `count` levels of `kind` cost on `shell`: each level's price, rounded on its own, so buying them at once costs what as many single buys do. */
export function levelsPrice(shell: Shell, strength: Strength, kind: StrengthKind, count: number): number {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += priceAt(shell, strength.levels[kind] + i);
  return sum;
}

/** The most levels of `kind` `honey` covers on `shell`, from the next, and what they cost. */
export function levelsCovered(shell: Shell, strength: Strength, kind: StrengthKind, honey: Num): { levels: number; price: number } {
  let levels = 0;
  let price = 0;
  // Prices grow ×1.5 a level, so a finite price passes any honey within a few thousand levels; past `Number`'s range it is Infinity and stops the count.
  for (;;) {
    const next = priceAt(shell, strength.levels[kind] + levels);
    if (!Number.isFinite(price + next) || !gte(honey, price + next)) return { levels, price };
    price += next;
    levels++;
  }
}

/** The honey a worker makes a second on ground worth 1, with `strength`'s foragers: `harvest.honey × (1 + adds × level)`. Every reader of a worker's honey takes it from here. */
export const honeyPerWorker = (strength: Strength): number => TUNING.harvest.honey * strengthFactor(strength, 'foragers');

/** A builder's work a second with `strength`'s craft: `builders.work × (1 + adds × level)`. Every builder's work is taken from here. */
export const builderWork = (strength: Strength): number => TUNING.builders.work * strengthFactor(strength, 'craft');

/** The wax a worker lays a second at warmth 1, with `strength`'s wax processing (the hive's own unless given): `wax.lay × (1 + adds × level)`, × ♄'s blessing and Votum's (spec 07, The tended hive; spec 08). Every reader of the wax laid takes it from here. */
export const waxPerWorker = (state: Pick<GameState, 'strength'> & Blessed, strength: Strength = state.strength): number =>
  TUNING.wax.lay * strengthFactor(strength, 'waxProcessing') * rateFactor(state, 'Saturn');

/** Each soldier's strike per second with `strength`'s stingers (the hive's own unless given): `strike.perSoldier × (1 + adds × level)`, × ♂'s blessing and Triplex's. */
export const strikePerSoldier = (state: Pick<GameState, 'strength'> & Blessed, strength: Strength = state.strength): number =>
  TUNING.strike.perSoldier * strengthFactor(strength, 'stingers') * rateFactor(state, 'Mars');

/** The honey the next measure of propolis costs on `shell`: `price × growth^bought` × the shell's prices, rounded to whole honey. */
export const propolisPrice = (shell: Shell, strength: Strength): number => Math.round(TUNING.strength.propolis.price * TUNING.strength.propolis.growth ** strength.propolis * shell.prices);

/** The propolis (spec 07, Settled): one budget, its base (`TUNING.propolis`) plus each point bought plus the points the planets grant. */
export const propolisTotal = (state: Pick<GameState, 'strength' | 'planetTime'>): number => TUNING.propolis + state.strength.propolis + optionsHeld(state).propolis;
