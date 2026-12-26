/**
 * Training (spec 09, Bees): every bee hatches a worker, and each building
 * but the Heart trains workers into its caste, one at a time, up to what is
 * wanted of it. The training queue says which caste is filled first; those
 * not in it share evenly after it. Two in five bees stay workers. The orders
 * that set them, with their legality, are here too. Pure.
 */
import { trainerOf, workingNow, type Workings } from './levers';
import { TUNING } from './tuning';
import { TRAINED, type ByCaste, type GameState, type HiveLife, type Orders, type TrainedCaste, type Want } from './state';

/** The hive's bees: the whole bees of the brood, and its castes. */
export interface Bees {
  readonly total: number;
  readonly workers: number;
  readonly nurses: number;
  readonly builders: number;
  readonly soldiers: number;
  readonly chandlers: number;
  readonly melissae: number;
}

/** Float error a whole bee forgives: a brood a hair short of a whole bee, by sums of hatches, counts it. */
const SLACK = 1e-6;

/** The whole bees of a brood. */
export const wholeBees = (brood: number): number => Math.floor(brood + SLACK);

/** The castes of `hive`: those trained, and the rest workers. */
export function castesOf(hive: Pick<HiveLife, 'brood' | 'trained'>): Bees {
  const total = wholeBees(hive.brood);
  const { trained } = hive;
  return { total, workers: Math.max(0, total - TRAINED.reduce((n, c) => n + trained[c], 0)), ...trained };
}

/** The hive's bees now. */
export const bees = (state: Pick<GameState, 'hive'>): Bees => castesOf(state.hive);

/** The bees of each trained caste at work: none of one whose building is stopped, though they are kept (spec 09, Lost ground). */
export const atWork = (trained: ByCaste, works: Workings): ByCaste => Object.fromEntries(TRAINED.map((c) => [c, works[trainerOf(c)].stands ? trained[c] : 0])) as unknown as ByCaste;

/**
 * How many of `caste` are wanted now: the number set, or all, and never past
 * its building's room. All the chandlers, or all the melissae, are no more
 * than the front has work for (`work`, from `frontWork`): past them a
 * chandler mostly waits at a wall that stands and a melissa crowds, a bee
 * kept from the soldiers and builders for little or nothing. Not so a caste
 * in the training queue: the player has asked for it by name, and all of it
 * is all there is room for (#514).
 */
export function wantedOf({ wants, queue }: Trainers['orders'], { works, work }: Pick<Trainers, 'works' | 'work'>, caste: TrainedCaste): number {
  const { room } = works[trainerOf(caste)];
  const want = wants[caste];
  if (want !== 'all') return Math.min(want, room);
  return queue.includes(caste) ? room : Math.min(work[caste] ?? Infinity, room);
}

/** The workers training may take from a hive of `total` bees with `workers` workers: those past the two in five that stay (`levers.workers`), at least one. */
export const spareWorkers = (total: number, workers: number): number => Math.max(0, workers - Math.max(1, Math.ceil(TUNING.levers.workers * total - 1e-9)));

/** What training reads besides the bees: the orders, the buildings as they work, and how many of a caste the front has work for (`frontWork`), where it says. */
export interface Trainers {
  readonly orders: Pick<Orders, 'wants' | 'queue'>;
  readonly works: Workings;
  readonly work: Partial<ByCaste>;
}

/** The castes that may be trained now, given how many there are of each: short of what is wanted, their building standing, and first in the queue; with none of the queue short, every caste short outside it. */
export function trainable(trained: ByCaste, { orders, works, work }: Trainers): readonly TrainedCaste[] {
  const short = (c: TrainedCaste): boolean => works[trainerOf(c)].stands && trained[c] < wantedOf(orders, { works, work }, c);
  const first = orders.queue.find(short);
  return first === undefined ? TRAINED.filter(short) : [first];
}

/** The hive's trained castes and the next bee of each. */
export type Classes = Pick<HiveLife, 'trained' | 'training'>;

/** Bees of one caste given out together, at the least: under it the last few are given one at a time. */
const BULK = 16;

/**
 * The bees the castes of `open` may be given at once: what handing out
 * `left` workers one at a time, to the caste furthest behind each time,
 * would surely give each of them. Null when no caste has `BULK` of them. The
 * castes level out at one share of what is wanted, so each is given up to
 * just short of the share at which the workers or the bees ready run out.
 */
function inBulk(open: readonly TrainedCaste[], trained: ByCaste, training: ByCaste, wanted: (c: TrainedCaste) => number, left: number): (readonly [TrainedCaste, number])[] | null {
  const ready = open.map((c) => ({ c, n: Math.min(Math.floor(training[c] + 1e-9), wanted(c) - trained[c]) }));
  const upTo = (share: number): number[] => ready.map(({ c, n }) => Math.max(0, Math.min(n, Math.floor(share * wanted(c)) - trained[c])));
  const total = (ns: readonly number[]): number => ns.reduce((n, x) => n + x, 0);
  let [low, high] = [0, 1];
  // A caste with none ready stops the sharing only of itself: the rest go on past it.
  if (total(upTo(1)) <= left) low = 1;
  else
    for (let i = 0; i < 40; i++) {
      const mid = (low + high) / 2;
      if (total(upTo(mid)) <= left) low = mid;
      else high = mid;
    }
  const given = upTo(low).map((n, i) => [ready[i]!.c, Math.max(0, n - 2 * open.length)] as const).filter(([, n]) => n >= BULK);
  return given.length === 0 ? null : given;
}

/**
 * One second of training (spec 09, Bees), with `spare` workers free to take.
 * Each building whose caste may be trained (`trainable`) is a second further
 * with its next bee; a bee ready takes a free worker, the caste furthest
 * behind what is wanted of it first, by share, ties in `TRAINED`'s order.
 * With no worker free the bee waits, ready, and one no longer wanted is let
 * go. The very same object when nothing moved.
 */
export function trainedOn(classes: Classes, spare: number, trainers: Trainers): Classes {
  const open = trainable(classes.trained, trainers);
  if (open.length === 0 && TRAINED.every((c) => classes.training[c] === 0)) return classes;
  const { works, orders } = trainers;
  const want = Object.fromEntries(TRAINED.map((c) => [c, wantedOf(orders, trainers, c)])) as unknown as ByCaste;
  const wanted = (c: TrainedCaste): number => want[c];
  const trained = { ...classes.trained };
  const training = { ...classes.training };
  const step = (c: TrainedCaste): number => 1 / works[trainerOf(c)].every;
  // A bee ready and waiting is not trained further; else the part of a second left over goes to the bee after.
  for (const c of open) training[c] = training[c] >= 1 - 1e-9 ? Math.max(1, step(c)) : training[c] + step(c);
  let left = spare;
  // Most of a great hive's bees at once, so the seconds of a hive of a billion take no longer than a small one's.
  for (;;) {
    const given = inBulk(trainable(trained, trainers), trained, training, wanted, left);
    if (given === null) break;
    for (const [c, n] of given) {
      trained[c] += n;
      training[c] -= n;
      left -= n;
    }
  }
  while (left > 0) {
    const next = trainable(trained, trainers)
      .filter((c) => training[c] >= 1 - 1e-9)
      .sort((a, b) => trained[a] / wanted(a) - trained[b] / wanted(b))[0];
    if (next === undefined) break;
    trained[next]++;
    training[next] = Math.max(0, training[next] - 1);
    left--;
  }
  for (const c of TRAINED) if (trained[c] >= wanted(c)) training[c] = 0;
  return { trained, training };
}

/** Whether `setWant` would change something: a trained caste, all its room or a whole number up to it, and not the one set. */
export const mayWant = (state: GameState, caste: TrainedCaste, want: Want): boolean =>
  TRAINED.includes(caste) && want !== state.orders.wants[caste] && (want === 'all' || (Number.isInteger(want) && want >= 0 && want <= workingNow(state)[trainerOf(caste)].room));

/** `state` with what is wanted of `caste` set: any past it are workers again at once. */
export function setWant(state: GameState, caste: TrainedCaste, want: Want): GameState {
  const orders = { ...state.orders, wants: { ...state.orders.wants, [caste]: want } };
  const has = state.hive.trained[caste];
  if (want === 'all' || has <= want) return { ...state, orders };
  return { ...state, orders, hive: { ...state.hive, trained: { ...state.hive.trained, [caste]: want } } };
}

/** Whether `queue` may be the training queue: trained castes, none twice, and not the one set. */
export const mayQueue = (state: GameState, queue: readonly TrainedCaste[]): boolean =>
  queue.every((c) => TRAINED.includes(c)) && new Set(queue).size === queue.length && queue.join() !== state.orders.queue.join();

/** `state` with the training queue set. */
export const setQueue = (state: GameState, queue: readonly TrainedCaste[]): GameState => ({ ...state, orders: { ...state.orders, queue: [...queue] } });

/** `queue` with `caste` moved to place `to`, from 0: past its end it goes last, and null takes it out. How a building's row sets its place. */
export function queuedAt(queue: readonly TrainedCaste[], caste: TrainedCaste, to: number | null): readonly TrainedCaste[] {
  const rest = queue.filter((c) => c !== caste);
  return to === null ? rest : [...rest.slice(0, Math.max(0, to)), caste, ...rest.slice(Math.max(0, to))];
}
