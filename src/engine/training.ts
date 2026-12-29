/**
 * Training (spec 09, Bees): every bee hatches a worker, and each building
 * but the Heart trains workers into its caste, one at a time, up to what is
 * wanted of it. The training queue is a list of the next bees, played once:
 * each entry has the next worker free, and the rest are shared evenly. Two
 * in five bees stay workers. The orders that set them, with their legality,
 * are here too. Pure.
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
  readonly scouts: number;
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

/**
 * How many of `caste` are wanted now: the number set, or all, and never past
 * its building's room. All the chandlers, the melissae or the scouts are no more
 * than there is work for (`work`, from `frontWork` and `scoutsFor`): past them a
 * chandler mostly waits at a wall that stands and a melissa crowds, a bee
 * kept from the soldiers and builders for little or nothing. A number set,
 * or a bee in the training queue, is asked for by name, and only the room
 * bounds it (#514, #521).
 */
export function wantedOf({ wants }: Pick<Orders, 'wants'>, { works, work }: Pick<Trainers, 'works' | 'work'>, caste: TrainedCaste): number {
  const { room } = works[trainerOf(caste)];
  const want = wants[caste];
  return want === 'all' ? Math.min(work[caste] ?? Infinity, room) : Math.min(want, room);
}

/** The workers training may take from a hive of `total` bees with `workers` workers: those past the share that stays (`stay`: two in five, or what Quick studies leaves), at least one. */
export const spareWorkers = (total: number, workers: number, stay: number = TUNING.levers.workers): number => Math.max(0, workers - Math.max(1, Math.ceil(stay * total - 1e-9)));

/** What training reads besides the bees: the orders, the buildings as they work, and how many of a caste the front has work for (`frontWork`), where it says. */
export interface Trainers {
  readonly orders: Pick<Orders, 'wants'>;
  readonly works: Workings;
  readonly work: Partial<ByCaste>;
}

/** The castes short of what is wanted of them, given how many there are of each: they share the workers the training queue leaves. */
export const trainable = (trained: ByCaste, { orders, works, work }: Trainers): readonly TrainedCaste[] => TRAINED.filter((c) => trained[c] < wantedOf(orders, { works, work }, c));

/** The hive's trained castes, the next bee of each, and the training queue, which training takes from. */
export interface Classes extends Pick<HiveLife, 'trained' | 'training'> {
  readonly queue: Orders['queue'];
}

/** Whether each entry of the queue may be trained: its building has room for it, past those there are and the entries before it. One that may not is passed over, and keeps its place. */
export function mayTrain({ trained, queue }: Pick<Classes, 'trained' | 'queue'>, works: Workings): readonly boolean[] {
  const asked = { ...trained };
  return queue.map((c) => asked[c] < works[trainerOf(c)].room && ++asked[c] > 0);
}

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
 * Each building whose caste is in the queue or short of what is wanted is a
 * second further with its next bee. The queue comes first: each entry with
 * room claims a free worker, in order, and has it once its bee is ready,
 * which takes the entry out. The workers no entry claims go to the bees
 * ready of the castes short, the one furthest behind what is wanted of it
 * first, by share, ties in `TRAINED`'s order. So the queue never stops a
 * building that has workers of its own to take. With no worker free the bee
 * waits, ready, and one no longer wanted is let go. The very same object
 * when nothing moved.
 */
export function trainedOn(classes: Classes, spare: number, trainers: Trainers): Classes {
  const { works, orders } = trainers;
  const may = mayTrain(classes, works);
  const asked = new Set(classes.queue.filter((_, i) => may[i]));
  const short = trainable(classes.trained, trainers);
  const open = TRAINED.filter((c) => asked.has(c) || short.includes(c));
  if (open.length === 0 && TRAINED.every((c) => classes.training[c] === 0)) return classes;
  const want = Object.fromEntries(TRAINED.map((c) => [c, wantedOf(orders, trainers, c)])) as unknown as ByCaste;
  const wanted = (c: TrainedCaste): number => want[c];
  const trained = { ...classes.trained };
  const training = { ...classes.training };
  const step = (c: TrainedCaste): number => 1 / works[trainerOf(c)].every;
  // A bee ready and waiting is not trained further; else the part of a second left over goes to the bee after.
  for (const c of open) training[c] = training[c] >= 1 - 1e-9 ? Math.max(1, step(c)) : training[c] + step(c);
  let left = spare;
  const queue = classes.queue.filter((c, i) => {
    if (!may[i] || left === 0) return true;
    left--;
    if (training[c] < 1 - 1e-9) return true;
    trained[c]++;
    training[c] = Math.max(0, training[c] - 1);
    return false;
  });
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
  // Of a caste with all that is wanted, only an entry's bee is kept: one the room still takes.
  const kept = mayTrain({ trained, queue }, works);
  for (const c of TRAINED) if (trained[c] >= wanted(c) && !queue.some((q, i) => q === c && kept[i])) training[c] = 0;
  return { trained, training, queue: queue.length === classes.queue.length ? classes.queue : queue };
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

/** Whether `queue` may be the training queue: trained castes, as many as it holds (`levers.queue`), and not the one set. */
export const mayQueue = (state: GameState, queue: readonly TrainedCaste[]): boolean =>
  queue.length <= TUNING.levers.queue && queue.every((c) => TRAINED.includes(c)) && queue.join() !== state.orders.queue.join();

/** `state` with the training queue set. */
export const setQueue = (state: GameState, queue: readonly TrainedCaste[]): GameState => ({ ...state, orders: { ...state.orders, queue: [...queue] } });
