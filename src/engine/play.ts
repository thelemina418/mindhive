/**
 * Where the hive plays itself out: every second of credited focus and of a
 * breather passes through `play`, held away time only once the honesty
 * report credits it, and an open page's wall-clock time through `openTo`
 * (engine.ts). The simulation (spec 02) advances in whole one-second steps:
 * hatch, then harvest. Pure.
 */
import { add, D } from './num';
import { bees, castes, harvestOrder, harvestRate, hatchRate } from './hive';
import type { GameState } from './state';

const STEP_MS = 1000;

/**
 * The hive played for `seconds` of simulated time: as many whole one-second
 * steps as it and the carried remainder make, the rest carried. Time is
 * counted in whole milliseconds, so many small advances equal one large one.
 */
export function play(state: GameState, seconds: number): GameState {
  if (!(seconds > 0) || !Number.isFinite(seconds)) return state;
  const total = state.hive.carry + Math.round(seconds * STEP_MS);
  const steps = Math.floor(total / STEP_MS);
  const carry = total - steps * STEP_MS;
  if (steps === 0) return { ...state, hive: { ...state.hive, carry } };
  // No ground changes hands yet, so the harvest order holds for the whole stretch.
  const order = harvestOrder(state);
  const hatch = hatchRate(order.length);
  let brood = state.hive.brood;
  let honey = state.honey;
  let workers = bees(state).workers;
  let rate = D(harvestRate(order, workers));
  for (let i = 0; i < steps; i++) {
    brood += hatch;
    const now = castes(Math.floor(brood)).workers;
    if (now !== workers) {
      workers = now;
      rate = D(harvestRate(order, workers));
    }
    honey = add(honey, rate);
  }
  return { ...state, honey, hive: { brood, carry } };
}
