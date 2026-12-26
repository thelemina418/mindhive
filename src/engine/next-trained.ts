/**
 * The next bee a building trains (#503): the time to it, or why none is
 * coming, read through the rule `play` steps (`trainedOn`, spec 09, Bees).
 * A building trains a second further each whole step, and the part of a step
 * already played is carried, so the time runs as smoothly as the clock.
 * Pure.
 */
import { workNow } from './lever-readout';
import { leverOf, workingNow } from './levers';
import { bees, spareWorkers, trainable, wantedOf } from './training';
import type { BuildingKind, GameState, TrainedCaste } from './state';

/** A step of the simulation, ms (`play.ts`). */
const STEP_MS = 1000;

/**
 * The next bee of a building's caste: the seconds of play to it and the
 * seconds each takes; or what it waits for: a building she stopped, more
 * room, more of the caste wanted, a caste before it in the training queue,
 * or a worker to spare.
 */
export type NextTrained =
  | { readonly seconds: number; readonly each: number }
  | { readonly waits: 'stopped' | 'room' | 'wanted' | 'worker' }
  | { readonly waits: 'queue'; readonly after: TrainedCaste };

/** The next bee `kind` trains. */
export function nextTrained(state: GameState, kind: Exclude<BuildingKind, 'heart'>): NextTrained {
  const caste = leverOf(kind).caste as TrainedCaste;
  const works = workingNow(state);
  const { stands, room, every } = works[kind];
  if (!stands) return { waits: 'stopped' };
  const { trained, training, carry } = state.hive;
  const trainers = { orders: state.orders, works, work: workNow(state) };
  if (trained[caste] >= wantedOf(state.orders.wants, trainers, caste)) return { waits: trained[caste] >= room ? 'room' : 'wanted' };
  const open = trainable(trained, trainers);
  if (!open.includes(caste)) return { waits: 'queue', after: open[0]! };
  const { total, workers } = bees(state);
  const steps = Math.max(1, Math.ceil((1 - training[caste]) * every - 1e-6));
  if (training[caste] >= 1 - 1e-9 && spareWorkers(total, workers) === 0) return { waits: 'worker' };
  return { seconds: Math.max(0, steps - carry / STEP_MS), each: every };
}
