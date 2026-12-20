/**
 * A comb's levels as numbers (spec 04, Combs and propolis): what each level
 * asks and gives. Apart from `combs.ts`, so the caste mix and the harvest
 * read them without its actions. Pure.
 */
import { TUNING } from './tuning';
import type { Combs } from './state';

/** The comb level of the deposit on `key`: 0 where none is kept. */
export const combIn = (combs: Combs, key: string): number => combs[key] ?? 0;

/** The workers the level after `level` asks: `comb.asks` for level 1, each after `comb.dearer` × the last (5, 10, 20, 40…). */
export const combAsks = (level: number): number => TUNING.comb.asks * TUNING.comb.dearer ** level;

/** What a comb at `level` multiplies its deposit's honey by: `1 + comb.honey × level`. */
export const combHoney = (level: number): number => 1 + TUNING.comb.honey * level;

/** The workers' room a comb at `level` adds to its cell: `comb.room × level`. */
export const combRoom = (level: number): number => TUNING.comb.room * level;
