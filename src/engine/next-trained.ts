/**
 * The next bee a building trains (#503): the time to it, or why none is
 * coming, read through the rule `play` steps (`trainedOn`, spec 09, Bees).
 * A building trains a second further each whole step, and the part of a step
 * already played is carried, so the time runs as smoothly as the clock.
 * Pure.
 */
import { workNow } from './lever-readout';
import { leverOf, workingNow } from './levers';
import { bees, mayTrain, spareWorkers, wantedOf } from './training';
import type { BuildingKind, GameState, TrainedCaste } from './state';

/** A step of the simulation, ms (`play.ts`). */
const STEP_MS = 1000;

/**
 * The next bee of a building's caste: the seconds of play to it and the
 * seconds each takes; or what it waits for: more
 * room, more of the caste wanted, the training queue, whose entries claim
 * every worker to spare, or a worker to spare.
 */
export type NextTrained =
  | { readonly seconds: number; readonly each: number }
  | { readonly waits: 'room' | 'wanted' | 'worker' }
  | { readonly waits: 'queue'; readonly after: TrainedCaste };

/** The next bee `kind` trains. */
export function nextTrained(state: GameState, kind: Exclude<BuildingKind, 'heart'>): NextTrained {
  const caste = leverOf(kind).caste as TrainedCaste;
  const works = workingNow(state);
  const { room, every } = works[kind];
  const { trained, training, carry } = state.hive;
  const queue = state.orders.queue;
  const may = mayTrain({ trained, queue }, works);
  const asked = queue.some((c, i) => c === caste && may[i]);
  if (!asked && trained[caste] >= wantedOf(state.orders, { works, work: workNow(state) }, caste)) return { waits: trained[caste] >= room ? 'room' : 'wanted' };
  const { total, workers } = bees(state);
  const spare = spareWorkers(total, workers);
  const claims = queue.filter((_, i) => may[i]);
  if (!asked && claims.length > 0 && claims.length >= spare) return { waits: 'queue', after: claims[0]! };
  if (training[caste] >= 1 - 1e-9 && spare === 0) return { waits: 'worker' };
  const steps = Math.max(1, Math.ceil((1 - training[caste]) * every - 1e-6));
  return { seconds: Math.max(0, steps - carry / STEP_MS), each: every };
}
