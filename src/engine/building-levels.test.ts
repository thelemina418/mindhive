import { describe, expect, it } from 'vitest';
import { advance, bees, buildersNow, hatchingNow, permits, room, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { placed, saved } from './saved.test-helper';
import { alsoHeld } from './ground.test-helper';

const MIN = 60_000;

/** `state` in a focus session on h1 begun at its clock (0 when it has none), for `minutes`. */
const focused = (state: GameState, minutes = 180): GameState => acted(state, { type: 'beginFocus', habit: 'h1', minutes, at: state.clock ?? 0 });

/** The building on `cell`'s level and work toward its next. */
const levelOf = (s: GameState, cell: string) => s.buildingLevels[cell] ?? { level: 1, work: 0 };

describe('the build-up order (spec 04, The tended hive, Orders and Levels)', () => {
  it('takes one entry a level, up to a building’s top, and an entry out again for free', () => {
    const s = placed(habited(), [['nursery', '1,0']]);
    const two = acted(s, { type: 'orderLevel', cell: '1,0', at: 0 }, { type: 'orderLevel', cell: '1,0', at: 0 });
    expect(two.orders.buildUp).toEqual(['1,0', '1,0']);
    expect(permits(two, { type: 'orderLevel', cell: '1,0' })).toEqual({ refused: true });
    const one = acted(two, { type: 'unorderLevel', cell: '1,0', at: 0 });
    expect(one.orders.buildUp).toEqual(['1,0']);
    expect(one.honey.eq(s.honey)).toBe(true);
    expect(permits(s, { type: 'unorderLevel', cell: '1,0' })).toEqual({ refused: true });
  });

  it('refuses a nectary, which has one level, and a cell with no building', () => {
    const s = placed({ ...habited(), planetTime: { Venus: 1.5 * 3600 } }, [['nectary', '1,0']]);
    expect(permits(s, { type: 'orderLevel', cell: '1,0' })).toEqual({ refused: true });
    expect(permits(s, { type: 'orderLevel', cell: '0,1' })).toEqual({ refused: true });
  });

  it('builds a building up a level by 300 builder-seconds and 600 honey, then takes its entry out', () => {
    // Two builders at 1 a second, 4 honey a second between them: level 2 at the 150th second.
    const s = focused(acted(placed(saved(), [['nursery', '1,0']], 50 * MIN), { type: 'orderLevel', cell: '1,0', at: 50 * MIN }));
    const before = advance(s, 149, 'focus');
    expect(levelOf(before, '1,0')).toEqual({ level: 1, work: 298 });
    const after = advance(before, 1, 'focus');
    expect(levelOf(after, '1,0')).toEqual({ level: 2, work: 0 });
    expect(after.orders.buildUp).toEqual([]);
    // With the order empty, the builders go back to the cells.
    expect(levelOf(advance(after, 60, 'focus'), '1,0')).toEqual({ level: 2, work: 0 });
  });

  it('spends the honey evenly as the work is done', () => {
    const tended = acted(placed(saved(), [['nursery', '1,0']], 50 * MIN), { type: 'orderLevel', cell: '1,0', at: 50 * MIN });
    const ordered = advance(focused(tended), 100, 'focus');
    const unordered = advance(focused(acted(tended, { type: 'unorderLevel', cell: '1,0', at: 50 * MIN })), 100, 'focus');
    // 100 seconds at 4 a second; the builders off the cells change no honey made, the workers' cells already built.
    expect(unordered.honey.sub(ordered.honey).toNumber()).toBeCloseTo(400, 6);
  });

  it('works in whole stretches: the builders go when the honey covers 30 seconds, and stay while it covers the next', () => {
    // 160 honey covers 30 seconds at 4 a second; they stay as the honey falls, by 4 less the workers' 0.6 a second.
    let s = focused(acted(placed(habited(), [['nursery', '1,0']]), { type: 'orderLevel', cell: '1,0', at: 0 }));
    let t = 0;
    for (; t < 120; t++) {
      const next = advance(s, 1, 'focus');
      if (levelOf(next, '1,0').work === levelOf(s, '1,0').work) break;
      s = next;
    }
    // A stretch of seconds, ended by honey short of the next second's 4.
    expect(t).toBeGreaterThan(30);
    expect(t).toBeLessThan(120);
    expect(s.honey.toNumber()).toBeLessThan(8);
    // Short of 120 honey again they build up cells, not the nursery.
    const later = advance(s, 60, 'focus');
    expect(later.honey.toNumber()).toBeLessThan(120);
    expect(levelOf(later, '1,0').work).toBe(levelOf(s, '1,0').work);
  });

  it('keeps a building’s level, work and entries when it moves, and loses them when it is taken down', () => {
    const built = advance(focused(acted(placed(saved(), [['nursery', '1,0']], 50 * MIN), { type: 'orderLevel', cell: '1,0', at: 50 * MIN }, { type: 'orderLevel', cell: '1,0', at: 50 * MIN })), 200, 'focus');
    const at = built.clock!;
    const tending = acted(built, { type: 'endFocus', at }, { type: 'dismiss', at });
    expect(levelOf(tending, '1,0').level).toBe(2);
    const moved = acted(tending, { type: 'moveBuilding', from: '1,0', to: '0,1', at });
    expect(levelOf(moved, '0,1')).toEqual(levelOf(tending, '1,0'));
    expect(moved.orders.buildUp).toEqual(['0,1']);
    const down = acted(moved, { type: 'takeDown', cell: '0,1', at });
    expect(down.buildingLevels).toEqual({});
    expect(down.orders.buildUp).toEqual([]);
  });
});

describe('a nursery at work (spec 04, The tended hive, Building kinds)', () => {
  it('has room for 3 nurses a level, who quicken the hatching by its cell’s warmth', () => {
    // 50 minutes saved: 1,-1 is at level 3 (it loses 0.03), 1,0 at level 2 (0.07), each loss ÷ 1.01 under ☉'s level 1 (#425): warmth 0.9703 and 0.9307.
    const s = saved();
    const warm = acted(placed(s, [['nursery', '1,-1']], 50 * MIN), { type: 'moveBees', caste: 'nurses', bees: 3, at: 50 * MIN });
    expect(room(warm).nurses).toBe(3);
    expect(permits(warm, { type: 'moveBees', caste: 'nurses', bees: 1 })).toEqual({ refused: true });
    // (1 + 3 × 0.9703) ÷ 300 a second: 46.93 an hour.
    expect(hatchingNow(warm) * 3600).toBeCloseTo(46.930693069, 6);
    const cooler = acted(placed(s, [['nursery', '1,0']], 50 * MIN), { type: 'moveBees', caste: 'nurses', bees: 3, at: 50 * MIN });
    // (1 + 3 × 0.9307) ÷ 300: 45.50 an hour.
    expect(hatchingNow(cooler) * 3600).toBeCloseTo(45.504950495, 6);
  });

  it('fills with new bees, nurses first, as it gives room', () => {
    const s = focused(placed(saved(), [['nursery', '1,-1']], 50 * MIN));
    expect(bees(advance(s, 40 * 60, 'focus')).nurses).toBe(3);
  });

  it('sends its nurses back to the workers and soldiers when it is taken down', () => {
    const s = acted(placed(saved(), [['nursery', '1,-1']], 50 * MIN), { type: 'moveBees', caste: 'nurses', bees: 3, at: 50 * MIN });
    const down = acted(s, { type: 'takeDown', cell: '1,-1', at: 50 * MIN });
    expect(bees(down).nurses).toBe(0);
    expect(bees(down).total).toBe(bees(s).total);
  });
});

describe('a lodge at work (spec 04, The tended hive, Building kinds)', () => {
  it('has room for 4 more builders a level, who work at its cell’s warmth', () => {
    // Four more cells held by hand, at level 0, for all eight to build up.
    const s = acted(placed(alsoHeld(saved(), '2,0', '2,-1', '1,1', '2,-2'), [['lodge', '1,-1']], 50 * MIN), { type: 'moveBees', caste: 'builders', bees: 4, at: 50 * MIN });
    expect(room(s).builders).toBe(8);
    expect(bees(s).builders).toBe(8);
    // The hive's own four at 1 a second, the lodge's four at its warmth, 1 − 0.03 ÷ 1.01 under ☉'s level 1.
    const w = 1 - 0.03 / 1.01;
    expect(buildersNow(s).map((p) => p.rate)).toEqual([1, 1, 1, 1, w, w, w, w]);
  });
});
