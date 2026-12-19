/**
 * The next bee (spec #400, item 1): how far the brood has grown toward its
 * next whole bee, and the time to it at the hatching rate now. The brood
 * grows by the hatching rate once a whole one-second step (`play.ts`), and
 * the time since the last step is carried (`hive.carry`), so the next bee
 * comes after the steps it still needs, less the part of a step already
 * carried. `grown` runs 0 to 1 as continuously as the clock, reaching 1 the
 * moment the bee hatches. Pure.
 */
import { fallen } from './front';
import { hatchingNow } from './hive';
import { wholeBees } from './caste-mix';
import type { GameState } from './state';

/** A step of the simulation, ms (`play.ts`). */
const STEP_MS = 1000;

/** The next bee: the share of it grown (0 to 1), the seconds of play to it, and the seconds a bee takes at this rate. */
export interface NextBee {
  readonly grown: number;
  readonly seconds: number;
  readonly each: number;
}

/** The next bee, or null while none hatches: the hatching rate is 0, or the shell has fallen and nothing more plays. */
export function nextBee(state: GameState): NextBee | null {
  if (fallen(state)) return null;
  const rate = hatchingNow(state);
  if (!(rate > 0) || !Number.isFinite(rate)) return null;
  const { brood, carry } = state.hive;
  // The steps still needed: the brood a hair short of a whole bee already counts it (`wholeBees`).
  const short = wholeBees(brood) + 1 - brood;
  const steps = Math.max(1, Math.ceil((short - 1e-6) / rate));
  const seconds = Math.max(0, steps - carry / STEP_MS);
  return { grown: Math.min(1, Math.max(0, 1 - seconds * rate)), seconds, each: 1 / rate };
}
