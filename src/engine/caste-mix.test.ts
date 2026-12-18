import { describe, expect, it } from 'vitest';
import { advanceTo, apply, bees, initialState, permits, room, type GameState } from './engine';
import { acted } from './cadence.test-helper';

const MIN = 60 * 1000;

/** A new game on Propylaia (seed 5), its clock started at 0. */
const fresh = (): GameState => advanceTo(initialState(5), 0);

/** `state` played through an untimed focus session from `from` to `to` ms, ended, and its report closed: back in tending. */
function session(state: GameState, from: number, to: number): GameState {
  const ended = acted(advanceTo(acted(state, { type: 'beginFocus', habit: null, minutes: null, at: from }), to), { type: 'endFocus', at: to });
  return ended.report ? acted(ended, { type: 'dismiss', at: to }) : ended;
}

describe('Propylaia as played (spec 02, The tended hive)', () => {
  it('begins an attempt with 12 bees, 6 workers, 2 builders, 4 soldiers and no nurses, and 160 honey', () => {
    const s = initialState(5);
    expect(bees(s)).toEqual({ total: 12, workers: 6, builders: 2, soldiers: 4, nurses: 0, champions: 0 });
    expect(s.honey.toNumber()).toBe(160);
  });

  it('hatches a bee every 300 s, whatever room the hive has', () => {
    // Room never limits the hatching: 30 minutes are 6 bees.
    expect(bees(session(fresh(), 0, 30 * MIN)).total).toBe(18);
  });
});

describe('the caste mix (spec 04, The tended hive, Orders)', () => {
  it('starts as played: nurses first, both at all their room, the soldiers at 40% kept to what the front can use', () => {
    expect(initialState(5).orders).toMatchObject({ soldiers: 40, onlyUsable: true, nurses: 'all', builders: 'all', first: 'nurses' });
  });

  it('gives each new bee to the builders while they are short of all their room, and the rest to the workers and soldiers', () => {
    // No nursery stands, so the nurses have no room and every new bee passes on to the builders. The hive has room for 4.
    const s = session(fresh(), 0, 10 * MIN);
    expect(bees(s)).toMatchObject({ total: 14, builders: 4, nurses: 0 });
    const later = session(s, 10 * MIN, 25 * MIN);
    // Three more: the builders are full, so the pool of 13 splits 40%: 5 soldiers, 8 workers.
    expect(bees(later)).toEqual({ total: 17, workers: 8, builders: 4, soldiers: 5, nurses: 0, champions: 0 });
  });

  it('hatches the builders only up to a number the player names', () => {
    const s = acted(fresh(), { type: 'setWant', caste: 'builders', want: 3, at: 0 });
    expect(bees(session(s, 0, 10 * MIN))).toMatchObject({ total: 14, builders: 3 });
  });

  it('keeps the soldiers’ share every second, so moving it in tending moves bees at once', () => {
    const s = acted(fresh(), { type: 'setCastes', soldiers: 60, at: 0 });
    // The pool of 10: 6 soldiers, 4 workers, before a second is played.
    expect(bees(s)).toMatchObject({ workers: 4, soldiers: 6 });
    // In steps of 5% only.
    expect(permits(s, { type: 'setCastes', soldiers: 62 })).toEqual({ refused: true });
  });

  it('stops the soldiers at what the front can use, with the box ticked, and keeps the share without it', () => {
    // 50 bees, 2 of them builders: a pool of 48, all soldiers at 100%. The court's front has 7 edges, room for 28 soldiers, and 10 more to harry.
    const s = acted({ ...fresh(), hive: { ...fresh().hive, brood: 50 } }, { type: 'setCastes', soldiers: 100, at: 0 });
    expect(room(s)).toMatchObject({ soldiers: 28, use: 38 });
    expect(bees(s)).toMatchObject({ workers: 10, soldiers: 38 });
    expect(bees(acted(s, { type: 'setOnlyUsable', onlyUsable: false, at: 0 }))).toMatchObject({ workers: 0, soldiers: 48 });
  });

  it('moves bees by hand to and from the builders, never past their room', () => {
    const s = acted(fresh(), { type: 'moveBees', caste: 'builders', bees: 2, at: 0 });
    expect(bees(s)).toEqual({ total: 12, workers: 5, builders: 4, soldiers: 3, nurses: 0, champions: 0 });
    // The builders' room is 4, and the nurses' none until a nursery stands.
    expect(permits(s, { type: 'moveBees', caste: 'builders', bees: 1 })).toEqual({ refused: true });
    expect(permits(fresh(), { type: 'moveBees', caste: 'nurses', bees: 1 })).toEqual({ refused: true });
    expect(bees(acted(s, { type: 'moveBees', caste: 'builders', bees: -4, at: 0 }))).toMatchObject({ builders: 0, workers: 7, soldiers: 5 });
  });

  it('carries a number that stood at the caste’s count along with a hand move, and leaves all its room as it is', () => {
    const named = acted(fresh(), { type: 'setWant', caste: 'builders', want: 2, at: 0 }, { type: 'moveBees', caste: 'builders', bees: 1, at: 0 });
    expect(named.orders.builders).toBe(3);
    expect(acted(fresh(), { type: 'moveBees', caste: 'builders', bees: 1, at: 0 }).orders.builders).toBe('all');
  });

  it('offers a new bee to the caste the player puts first', () => {
    const s = acted(fresh(), { type: 'setFirst', caste: 'builders', at: 0 });
    expect(s.orders.first).toBe('builders');
    expect(permits(s, { type: 'setFirst', caste: 'builders' })).toEqual({ refused: true });
  });

  it('waits for tending, as every order does', () => {
    const s = acted(fresh(), { type: 'beginFocus', habit: null, minutes: 25, at: 0 });
    expect(permits(s, { type: 'moveBees', caste: 'builders', bees: 1 })).toEqual({ waits: 'focus' });
    expect(apply(s, { type: 'setOnlyUsable', onlyUsable: false, at: 0 })).toBe(s);
  });
});
