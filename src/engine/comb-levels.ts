/**
 * A comb's levels as numbers (spec 04, Combs): what each level
 * asks and gives. Apart from `combs.ts`, so the harvest
 * reads them without its actions. Pure.
 */
import { TUNING } from './tuning';
import type { Combs } from './state';

/** The comb level of the deposit on `key`: 0 where none is kept. */
export const combIn = (combs: Combs, key: string): number => combs[key] ?? 0;

/** The workers the level after `level` asks: `comb.asks` for level 1, each after `comb.dearer` × the last, rounded (5, 13, 34, 88…). */
export const combAsks = (level: number): number => Math.round(TUNING.comb.asks * TUNING.comb.dearer ** level);

/** What a comb at `level` multiplies its deposit's honey by: `comb.honey^level`. */
export const combHoney = (level: number): number => TUNING.comb.honey ** level;
