/**
 * The variety catalogue and the one table of tunable numbers. Every number the
 * pace runner may tune lives in TUNING; the catalogue only refers to it.
 */
import { add, mul, type Num } from './num';
import type { Planet, Variety } from './hive';

/** Every tunable number of the hive, in one place (mechanics-nigredo.md). */
export const TUNING = {
  /** Raw qi/s a Sol emits. */
  solEmission: 1,
  /** Sol's Sulphur: the multiplier on qi passing through it, its own included. */
  sulphur: 2,
  /** How much faster the whole hive runs during a breather. */
  breather: 2,
  /** Luna's Salt: the share of passing qi fixed into Tide during flow. */
  salt: 0.3,
  /**
   * The zodiac multiplier for each element: tinted qi becomes honey at ×(1 +
   * this). Every one is 0 until the zodiac lands (spec 05).
   */
  zodiac: { Fire: 0, Water: 0, Air: 0, Earth: 0 } as Readonly<Record<Element, number>>,
} as const;

/** The four elements a glyph may tint qi with. Spirit comes later. */
export type Element = 'Fire' | 'Water' | 'Air' | 'Earth';

export type Principle = 'Sulphur' | 'Salt' | 'Mercury';

/**
 * Qi on its way along a route; each glyph's step passes it on. Later
 * principles may extend this packet.
 */
export interface Qi {
  /** qi/s still travelling to the Heart. */
  readonly rate: Num;
  /** The element of the last glyph that tinted it, or null while raw. */
  readonly tint: Element | null;
  /** qi/s fixed into Tide along the way so far. */
  readonly fixed: Num;
}

export interface VarietyInfo {
  readonly planet: Planet;
  readonly principle: Principle;
  /** Raw qi/s emitted, for a source; absent for a glyph that emits nothing. */
  readonly emits?: number;
  /**
   * The glyph's principle, applied once to the qi passing through it.
   * `fixing` is true in flow, when Salt fixes qi into Tide, and false in a
   * breather, when it fixes nothing.
   */
  readonly step: (qi: Qi, fixing: boolean) => Qi;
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
  Luna: {
    planet: 'Moon',
    principle: 'Salt',
    step: (qi, fixing) =>
      fixing
        ? { rate: mul(qi.rate, 1 - TUNING.salt), tint: 'Water', fixed: add(qi.fixed, mul(qi.rate, TUNING.salt)) }
        : { ...qi, tint: 'Water' },
  },
  Hermes: { planet: 'Mercury', principle: 'Mercury', step: through },
  Aphrodite: { planet: 'Venus', principle: 'Mercury', step: through },
};
