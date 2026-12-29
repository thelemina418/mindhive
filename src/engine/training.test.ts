/** Training (spec 09, Bees; The training queue): workers trained one at a time into the caste wanted, the queue's bees first. */
import { describe, expect, it } from 'vitest';
import { advance, bees, DEFAULT_ORDERS, initialState, permits, nextTrained, spareWorkers, TUNING, workingNow, type ByCaste, type GameState, type Orders } from './engine';
import { acted, habited } from './cadence.test-helper';
import { alsoHeld, broodOf, raised, trained } from './ground.test-helper';

/** A hive of `brood` bees, all workers, with a nursery, a lodge and an armoury at level 1 (room 5 each) and `orders`. */
function trainers(brood: number, orders: Partial<Orders> = {}, had: Partial<ByCaste> = {}): GameState {
  const s = alsoHeld({ ...habited(), hive: { ...habited().hive, ...broodOf(brood) } }, '2,0', '1,1');
  const built = trained(raised(s, { nursery: 1, lodge: 1, armoury: 1 }), had);
  return { ...built, orders: { ...built.orders, ...orders } };
}

const play = (s: GameState, seconds: number): GameState => advance(s, seconds, 'focus');
const castes = (s: GameState): ByCaste => s.hive.trained;

describe('training (spec 09, Bees)', () => {
  it('starts an attempt with every bee a worker, and every bee hatched is one', () => {
    expect(bees(initialState())).toEqual({ total: 36, workers: 36, nurses: 0, builders: 0, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 });
    // No building raised: 1,000 s hatch 3 bees.
    const s = play(habited(), 1000);
    expect(bees(s)).toEqual({ total: 39, workers: 39, nurses: 0, builders: 0, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 });
  });

  it('trains one bee at a time, a level 1 building one in 20 s, in sessions and breathers', () => {
    const s = trainers(40, { wants: { nurses: 0, builders: 0, soldiers: 'all', chandlers: 0, melissae: 0, scouts: 0 } });
    expect(castes(play(s, 19)).soldiers).toBe(0);
    expect(castes(play(s, 20)).soldiers).toBe(1);
    expect(castes(play(s, 59)).soldiers).toBe(2);
    expect(castes(play(s, 100)).soldiers).toBe(5);
    expect(castes(advance(s, 20, 'breather')).soldiers).toBe(1);
    expect(advance(s, 3600, 'tending')).toBe(s);
  });

  it('trains no more than its room, and no more than is wanted', () => {
    const s = trainers(60, { wants: { nurses: 2, builders: 'all', soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 } });
    expect(castes(play(s, 600))).toEqual({ nurses: 2, builders: 5, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 });
    expect(play(s, 600).hive.training).toEqual({ nurses: 0, builders: 0, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 });
  });

  it('gives the same state for many small advances as for one large one', () => {
    const s = trainers(20, { queue: ['builders', 'soldiers', 'builders'] });
    const one = play(s, 700);
    let many = s;
    for (let t = 0; t < 700; t += 0.7) many = play(many, Math.min(0.7, 700 - t));
    expect(one.hive.trained).not.toEqual(s.hive.trained);
    expect(many.hive).toEqual(one.hive);
    expect(many.honey.eq(one.honey)).toBe(true);
  });

  it('keeps two in five bees workers, and at least one', () => {
    expect([1, 2, 5, 12, 20].map((n) => n - spareWorkers(n, n))).toEqual([1, 1, 2, 5, 8]);
    // 12 bees with every building wanting all its room, 15: 5 stay workers.
    const s = play({ ...trainers(12) }, 200);
    expect(bees(s)).toMatchObject({ total: 12, workers: 5 });
    // The bee that would be next waits ready, and is trained once a worker is free to take.
    expect(Math.max(...Object.values(s.hive.training))).toBeCloseTo(1, 6);
  });
});

describe('what is wanted (spec 09, Bees)', () => {
  it('lowered, turns the bees past it back into workers at once', () => {
    const s = trainers(30, {}, { soldiers: 5 });
    const fewer = acted(s, { type: 'setWant', caste: 'soldiers', want: 2, at: 0 });
    expect(bees(fewer)).toEqual({ total: 30, workers: 28, nurses: 0, builders: 0, soldiers: 2, chandlers: 0, melissae: 0, scouts: 0 });
    expect(fewer.orders.wants.soldiers).toBe(2);
  });

  it('is any whole number up to the room, or all of it, and waits in focus', () => {
    const s = trainers(30);
    for (const want of [0, 3, 5]) expect(permits(s, { type: 'setWant', caste: 'soldiers', want }), `${want}`).toBe(true);
    for (const want of [6, -1, 1.5, Number.NaN, 'all'] as const) expect(permits(s, { type: 'setWant', caste: 'soldiers', want }), `${want}`).toEqual({ refused: true });
    const focused = acted(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 50, at: 0 });
    expect(permits(focused, { type: 'setWant', caste: 'soldiers', want: 3 })).toEqual({ waits: 'focus' });
    expect(permits(focused, { type: 'setQueue', queue: ['nurses'] })).toEqual({ waits: 'focus' });
  });

  it('is all of the room as an attempt begins, following it as a level is raised', () => {
    expect(DEFAULT_ORDERS).toMatchObject({ wants: { nurses: 'all', builders: 'all', soldiers: 'all', chandlers: 'all', melissae: 'all' }, queue: [] });
    const s = raised(trainers(60, { wants: { nurses: 0, builders: 0, soldiers: 'all', chandlers: 0, melissae: 0, scouts: 0 } }), { armoury: 1 });
    expect(workingNow(s).armoury.room).toBe(6);
    expect(castes(play(s, 600)).soldiers).toBe(6);
  });
});

describe('the training queue (spec 09, The training queue; #521)', () => {
  /** 13 bees, five of them trained: two workers to spare. */
  const few = (queue: Orders['queue'], wants: Partial<Orders['wants']> = {}) => trainers(13, { queue, wants: { nurses: 'all', builders: 'all', soldiers: 'all', chandlers: 0, melissae: 0, scouts: 0, ...wants } }, { nurses: 3, builders: 2 });

  it('gives the next workers free to its entries, in order, and takes each out as it is trained', () => {
    const s = few(['soldiers', 'soldiers']);
    expect(spareWorkers(bees(s).total, bees(s).workers)).toBe(2);
    const one = play(s, 20);
    expect(castes(one)).toMatchObject({ nurses: 3, builders: 2, soldiers: 1 });
    expect(one.orders.queue).toEqual(['soldiers']);
    const both = play(s, 40);
    expect(castes(both)).toMatchObject({ nurses: 3, builders: 2, soldiers: 2 });
    expect(both.orders.queue).toEqual([]);
  });

  it('plays once: empty, the buildings fill as they did', () => {
    const s = trainers(60, { queue: ['soldiers'] });
    const on = play(s, 600);
    expect(on.orders.queue).toEqual([]);
    expect(castes(on)).toEqual({ nurses: 5, builders: 5, soldiers: 5, chandlers: 0, melissae: 0, scouts: 0 });
  });

  it('stops no building that has a worker its entries do not claim', () => {
    // 60 bees: workers for all three at once.
    expect(castes(play(trainers(60, { queue: ['soldiers', 'soldiers', 'soldiers'] }), 60))).toEqual({ nurses: 3, builders: 3, soldiers: 3, chandlers: 0, melissae: 0, scouts: 0 });
  });

  it('trains an entry past the number wanted, up to the room', () => {
    const s = trainers(60, { wants: { nurses: 0, builders: 0, soldiers: 1, chandlers: 0, melissae: 0, scouts: 0 }, queue: ['soldiers', 'soldiers', 'soldiers'] });
    const on = play(s, 100);
    expect(castes(on).soldiers).toBe(3);
    expect(on.orders.queue).toEqual([]);
    expect(on.hive.training.soldiers).toBe(0);
  });

  it('passes over an entry with no room or no building, which keeps its place and claims no worker', () => {
    const full = play(trainers(60, { queue: ['nurses', 'soldiers'], wants: { nurses: 'all', builders: 0, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 } }, { nurses: 5 }), 20);
    expect(castes(full)).toMatchObject({ nurses: 5, soldiers: 1 });
    expect(full.orders.queue).toEqual(['nurses']);
    // Room for it: a level more.
    expect(play(raised(full, { nursery: 1 }), 40).orders.queue).toEqual([]);
    const s = few(['chandlers', 'soldiers']);
    expect(play(s, 20).orders.queue).toEqual(['chandlers']);
  });

  it('empty, shares the workers free evenly between the buildings that want bees', () => {
    // 13 bees and 1 hatched: 6 stay workers, and 8 are shared between three buildings wanting 5 each.
    const shared = castes(play(trainers(13), 400));
    expect(shared).toEqual({ nurses: 3, builders: 3, soldiers: 2, chandlers: 0, melissae: 0, scouts: 0 });
    // By share of what is wanted: 10 bees and 1 hatched leave 6 to train, 5 nurses wanted and 2 soldiers.
    const s = play(trainers(10, { wants: { nurses: 'all', builders: 0, soldiers: 2, chandlers: 0, melissae: 0, scouts: 0 } }), 400);
    expect(bees(s).workers).toBe(5);
    expect(castes(s)).toEqual({ nurses: 4, builders: 0, soldiers: 2, chandlers: 0, melissae: 0, scouts: 0 });
  });

  it('is set as a list of trained castes, any of them many times, as long as it may be', () => {
    const s = trainers(20);
    const of = (n: number): Orders['queue'] => Array.from({ length: n }, () => 'nurses' as const);
    expect(acted(s, { type: 'setQueue', queue: ['nurses', 'nurses', 'builders'], at: 0 }).orders.queue).toEqual(['nurses', 'nurses', 'builders']);
    expect(permits(s, { type: 'setQueue', queue: of(TUNING.levers.queue) })).toBe(true);
    for (const queue of [[], of(TUNING.levers.queue + 1), ['workers']] as never[]) expect(permits(s, { type: 'setQueue', queue })).toEqual({ refused: true });
  });
});

describe('the next bee a building trains (#503)', () => {
  const NONE: Orders['wants'] = { nurses: 0, builders: 0, soldiers: 'all', chandlers: 0, melissae: 0, scouts: 0 };

  it('counts down with the hive, and the bee joins when it runs out', () => {
    const s = trainers(40, { wants: NONE });
    expect(nextTrained(s, 'armoury')).toEqual({ seconds: 20, each: expect.closeTo(20, 9) });
    expect(nextTrained(play(s, 7.5), 'armoury')).toEqual({ seconds: 12.5, each: expect.closeTo(20, 9) });
    expect(nextTrained(play(s, 19), 'armoury')).toEqual({ seconds: 1, each: expect.closeTo(20, 9) });
    expect(castes(play(s, 20)).soldiers).toBe(1);
    expect(nextTrained(play(s, 20), 'armoury')).toEqual({ seconds: 20, each: expect.closeTo(20, 9) });
  });

  it('says what it waits for where no bee is coming', () => {
    const s = trainers(40, { wants: { ...NONE, nurses: 2, builders: 'all' }, queue: Array.from({ length: 5 }, () => 'builders' as const) }, { nurses: 2, soldiers: 1 });
    expect(nextTrained(s, 'nursery')).toEqual({ waits: 'wanted' });
    // Of 40 bees more are to spare than the queue claims.
    expect(nextTrained(s, 'armoury')).toMatchObject({ seconds: 20 });
    // Of 13 bees two are to spare, both claimed.
    const claimed = trainers(13, { wants: { ...NONE, builders: 'all' }, queue: ['builders', 'builders'] }, { nurses: 5 });
    expect(spareWorkers(bees(claimed).total, bees(claimed).workers)).toBe(2);
    expect(nextTrained(claimed, 'armoury')).toEqual({ waits: 'queue', after: 'builders' });
    expect(nextTrained(claimed, 'lodge')).toMatchObject({ seconds: 20 });
    // Wanted no more, but asked for by the queue.
    expect(nextTrained({ ...s, orders: { ...s.orders, queue: ['nurses'] } }, 'nursery')).toMatchObject({ seconds: 20 });
    expect(nextTrained(trainers(40, {}, { soldiers: 5 }), 'armoury')).toEqual({ waits: 'room' });
    expect(nextTrained(s, 'chandlery')).toEqual({ waits: 'room' });
    // Ten bees, four of whom stay workers, six trained already: the bee is ready and no worker is to spare.
    const short = play(trainers(10, { wants: { ...NONE, nurses: 5 } }, { nurses: 5, soldiers: 1 }), 25);
    expect(spareWorkers(bees(short).total, bees(short).workers)).toBe(0);
    expect(nextTrained(short, 'armoury')).toEqual({ waits: 'worker' });
  });
});
