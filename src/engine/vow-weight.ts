/**
 * The Weight vow (spec 17, #198; GLOSSARY: Vow): every resistance multiplied,
 * the plain option, for the jelly multiplier alone. Fulfilled, a permanent
 * conquest multiplier apart from the Queen row's (`weightConquest`, read by
 * the router). Imports only types from vows.ts, which imports this.
 */
import type { VowDef } from './vows';
import type { Hive } from './hive';
import type { Vows } from './vow-state';
import { mul } from './num';
import { TUNING } from './tuning';

/** `hive` with every qliphah's resistance ×`TUNING.vows.Weight.resistance`. */
const heavier = (hive: Hive): Hive => ({
  ...hive,
  cells: Object.fromEntries(
    Object.entries(hive.cells).map(([k, c]) => [k, c.kind === 'sealed' ? { ...c, resistance: mul(c.resistance, TUNING.vows.Weight.resistance) } : c]),
  ),
});

/**
 * How many times diverted qi counts against resistance for Weight's reward:
 * `TUNING.vows.Weight.conquest` once Weight rewards the hive, else ×1. The
 * router multiplies it into every target's `counts`, beside the Queen row's.
 */
export const weightConquest = (vows: Pick<Vows, 'rewards'>): number => (vows.rewards.includes('Weight') ? TUNING.vows.Weight.conquest : 1);

export const WEIGHT: VowDef = {
  id: 'Weight',
  hardship: 'every resistance multiplied',
  reward: 'a permanent conquest multiplier',
  effect: { founded: heavier },
  fulfilled: {},
};
