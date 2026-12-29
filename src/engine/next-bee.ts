/**
 * The next bee (spec #400, item 1): how far the brood has grown toward its
 * next whole bee, and the time to it at the hatching rate now. The brood
 * grows by the hatching rate once a whole one-second step (`play.ts`), and
 * the time since the last step is carried (`hive.carry`), so the next bee
 * comes after the steps it still needs, less the part of a step already
 * carried. `grown` runs 0 to 1 as continuously as the clock, reaching 1 the
 * moment the bee hatches. Pure.
 */
import { hatchingNow } from './hive';
import { secondsAhead } from './rates';
import { wholeBees } from './training';
import type { GameState } from './state';

/** A step of the simulation, ms (`play.ts`). */
const STEP_MS = 1000;

/** The next bee: the share of it grown (0 to 1), the real seconds to it, and the seconds of play a bee takes at this rate. */
export interface NextBee {
  readonly grown: number;
  readonly seconds: number;
  readonly each: number;
}

/** The next bee, or null while none hatches: the hatching rate is 0. A fallen shell the hive stays on plays on (spec 06, Between shells), and hatches. */
export function nextBee(state: GameState): NextBee | null {
  const rate = hatchingNow(state);
  if (!(rate > 0) || !Number.isFinite(rate)) return null;
  const { brood } = state.hive;
  // The steps still needed: the brood a hair short of a whole bee already counts it (`wholeBees`).
  const short = wholeBees(brood) + 1 - brood;
  const steps = Math.max(1, Math.ceil((short - 1e-6) / rate));
  const left = Math.max(0, steps - state.hive.carry / STEP_MS);
  return { grown: Math.min(1, Math.max(0, 1 - left * rate)), seconds: secondsAhead(state, steps), each: 1 / rate };
}
