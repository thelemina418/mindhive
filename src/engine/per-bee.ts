/**
 * What one bee does with a kind's levels (#412, item 3): the strength row's
 * tether to the map. Each kind's rate for a single bee of the caste it serves,
 * a second, at the engine's own reference, with the achievements, Quickening and
 * vows the hive has now: a worker's honey on ground worth 1 (yield 1, level 0,
 * no deposit), a builder's work, a soldier's strike, a nurse's hatching and a
 * worker's wax, each at warmth 1 (the hive's own builders always work at it).
 * Read through the same rules `play` uses, so the row and the map agree. Pure.
 */
import { hatchRate } from './hive';
import { builderWork, honeyPerWorker, strikePerSoldier, waxPerWorker } from './strength';
import { achievementFactor } from './achievements';
import { harvesting } from './rates';
import type { GameState, Strength, StrengthKind } from './state';

/** `state`'s strength with `kind` at `level`. */
const holding = (state: GameState, kind: StrengthKind, level: number): Strength => ({ ...state.strength, levels: { ...state.strength.levels, [kind]: level } });

/**
 * One bee's rate a second with `level` levels of `kind` (the module's
 * reference): honey for foragers (× Iterum's), work for craft, hold
 * struck for stingers (× Triplex's), bees hatched for brood (one nurse's share
 * of the hatching, × Quickening, Ascesis and Transitus's) and wax laid for wax
 * processing (× Votum's).
 */
export function perBee(state: GameState, kind: StrengthKind, level: number): number {
  const strength = holding(state, kind, level);
  switch (kind) {
    case 'foragers':
      return honeyPerWorker(strength) * harvesting(state).harvest;
    case 'craft':
      return builderWork(strength);
    case 'stingers':
      return strikePerSoldier(state, strength);
    case 'brood': {
      const hatching = (nursed: number) => hatchRate(nursed, strength, state.queen, state.vows, achievementFactor(state, 'hatching'));
      return hatching(1) - hatching(0);
    }
    case 'waxProcessing':
      return waxPerWorker(state, strength);
  }
}
