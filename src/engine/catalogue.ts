/**
 * The variety catalogue and the one table of tunable numbers. Every number the
 * pace runner may tune lives in TUNING; the catalogue only refers to it.
 */
import { mul, type Num } from './num';
import type { Planet, Variety } from './hive';

/** Every tunable number of the hive, in one place (mechanics-nigredo.md). */
export const TUNING = {
  /** Raw qi/s a Sol emits. */
  solEmission: 1,
  /** Sol's Sulphur: the multiplier on qi passing through it, its own included. */
  sulphur: 2,
  /** How much faster the whole hive runs during a breather. */
  breather: 2,
} as const;

export type Principle = 'Sulphur' | 'Salt' | 'Mercury';

/**
 * Qi on its way along a route. Later principles extend this packet (tint, the
 * share fixed into Tide); each glyph's step passes it on.
 */
export interface Qi {
  /** qi/s */
  readonly rate: Num;
}

export interface VarietyInfo {
  readonly planet: Planet;
  readonly principle: Principle;
  /** Raw qi/s emitted, for a source; absent for a glyph that emits nothing. */
  readonly emits?: number;
  /** The glyph's principle, applied once to the qi passing through it. */
  readonly step: (qi: Qi) => Qi;
}

/** Passes qi on unchanged: for varieties whose effect has not landed yet. */
const through = (qi: Qi): Qi => qi;

export const CATALOGUE: Record<Variety, VarietyInfo> = {
  Sol: {
    planet: 'Sun',
    principle: 'Sulphur',
    emits: TUNING.solEmission,
    step: (qi) => ({ ...qi, rate: mul(qi.rate, TUNING.sulphur) }),
  },
  Luna: { planet: 'Moon', principle: 'Salt', step: through },
  Hermes: { planet: 'Mercury', principle: 'Mercury', step: through },
  Aphrodite: { planet: 'Venus', principle: 'Mercury', step: through },
};
