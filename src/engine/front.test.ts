import { describe, expect, it } from 'vitest';
import { advance, advanceTo, fallen, fallsIn, front, notches, initialState, strikes, type Cell, type GameState } from './engine';
import { D } from './num';
import { acted } from './cadence.test-helper';
import { crafted, held, LILITH_HEART } from './ground.test-helper';

describe('the strike (spec 02, The simulation, step 3)', () => {
  it('finds the front: the shell’s cells beside the hive’s', () => {
    // The hive holds 0,0 1,0 1,-1 0,1; beside them on Lilith's ground (0,-1, -1,1, -1,2 and 1,-2 are off her formation) are five cells.
    expect([...front(initialState(5, 'lilith'))].sort()).toEqual(['0,2', '1,1', '2,-1', '2,-2', '2,0']);
  });

  it('splits 60/25/15 over the three best cells, ranked wide: shallowest, nearest to falling, then key', () => {
    // 400 bees, 40% soldiers (160), capped at what the front can use: its 7 edges (0,2 1, 1,1 2, 2,-1 2, 2,-2 1, 2,0 1)
    // × 4 + 10 = 38 soldiers, striking 38 hold/s. Every front cell is depth 2; 2,-1 is the nearest to falling, then 1,1,
    // then the rest by key: "0,2" first.
    const s = crafted({ '2,-1': { hold: D(10) }, '1,1': { hold: D(500) } }, 400);
    const struck = strikes(s);
    expect(Object.keys(struck)).toEqual(['2,-1', '1,1', '0,2']);
    expect(struck['2,-1']).toBeCloseTo(38 * 0.6, 9);
    expect(struck['1,1']).toBeCloseTo(38 * 0.25, 9);
    expect(struck['0,2']).toBeCloseTo(38 * 0.15, 9);
  });

  it('ranks shallower cells first, whatever their hold', () => {
    // Hold 2,0 (depth 2): 3,-1 (depth 3) joins the front but ranks after every depth-2 cell.
    const s = crafted({ '2,0': { side: 'hive', hold: D(100) }, '3,-1': { hold: D(1) } }, 100);
    expect(front(s)).toContain('3,-1');
    expect(Object.keys(strikes(s))).not.toContain('3,-1');
  });

  it('gives all of the strike to the only cell on the front', () => {
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5, 'lilith').map.cells)) cells[key] = { side: 'hive' };
    cells[LILITH_HEART] = { side: 'shell' };
    // 100 bees, 40% soldiers (40), capped at what the front can use: Lilith's heart has one cell beside it, one edge, × 4 + 10 = 14.
    expect(strikes(crafted(cells, 100))).toEqual({ [LILITH_HEART]: 14 });
  });
});

/** `state` with the soldiers' cap turned off, in tending at 0: every soldier the share gives strikes. */
const uncapped = (state: GameState): GameState => acted(advanceTo(state, 0), { type: 'setCapped', capped: false, at: 0 });

/** Every cell the hive's but Lilith's heart, at `hold`. */
function besieged(hold: number): GameState {
  const cells: Record<string, Partial<Cell>> = {};
  for (const key of Object.keys(initialState(5, 'lilith').map.cells)) cells[key] = { side: 'hive', hold: D(100) };
  cells[LILITH_HEART] = { side: 'shell', hold: D(hold) };
  return crafted(cells, 100);
}

describe('strike, take and recover (spec 02, The simulation, steps 3–5)', () => {
  it('strikes a cell and lets it recover 0.2% of its full hold, in one step', () => {
    // 400 bees with the cap off: 160 soldiers (40%); 2,-1 (depth 2, full hold 11 457.33, recovering 22.91/s), the nearest to falling, is struck 160 × 0.6 = 96/s.
    const s = advance(uncapped(crafted({ '2,-1': { hold: D(600) } }, 400)), 1, 'focus');
    expect(s.map.cells['2,-1']!.hold.toNumber()).toBeCloseTo(600 - 96 + 0.002 * 11_457.329254817001, 9);
  });

  it('recovers the shell’s cells up to their full hold and no further', () => {
    // 0 bees: nothing strikes. 2,0 at 600 gains 22.91; 2,-1 at 11 440 stops at 11 457.33.
    const s = advance(crafted({ '2,0': { hold: D(600) }, '2,-1': { hold: D(11_440) } }, 0), 1, 'focus');
    expect(s.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(600 + 0.002 * 11_457.329254817001, 9);
    expect(s.map.cells['2,-1']!.hold.toNumber()).toBe(11_457.329254817001);
  });

  it('takes a cell whose hold reaches 0, at the hive’s full hold', () => {
    const s = advance(crafted({ '2,-1': { hold: D(5) } }, 400), 1, 'focus');
    expect(s.map.cells['2,-1']).toMatchObject({ side: 'hive' });
    expect(s.map.cells['2,-1']!.hold.toNumber()).toBe(100);
  });

  it('grows the hive’s ground over an advance, with soldiers to outstrike her recovery', () => {
    // A new game's 4 soldiers stall on Lilith (#340); 400 bees with the cap off (160 soldiers) take ground.
    const start = uncapped(crafted({}, 400));
    const s = advance(start, 3600, 'focus');
    expect(held(s).length).toBeGreaterThan(held(start).length);
    for (const key of held(s)) expect(s.map.cells[key]!.hold.toNumber()).toBeLessThanOrEqual(100);
  });

  it('stops when Lilith’s heart is taken: later time changes nothing but the clock and credited time', () => {
    const s = advance(besieged(10), 1, 'focus');
    expect(fallen(s)).toBe(true);
    const later = advance(s, 3600, 'focus');
    expect(later.map).toEqual(s.map);
    expect(later.hive).toEqual(s.hive);
    expect(later.honey.eq(s.honey)).toBe(true);
    expect(later.credited).not.toEqual(s.credited);
  });

  it('gives the same map for one advance as for many', () => {
    const one = advance(initialState(5, 'lilith'), 1800, 'focus');
    let many = initialState(5, 'lilith');
    for (let t = 0; t < 1800; t += 0.7) many = advance(many, Math.min(0.7, 1800 - t), 'focus');
    expect(many.map).toEqual(one.map);
    expect(many.hive).toEqual(one.hive);
  });
});

describe('notches (spec 02, The contest)', () => {
  it('cuts 1 when strike ÷ recovery ≤ 1, 2 up to 3, 3 past it, and none when not struck', () => {
    expect(notches(0, 6)).toBe(0);
    expect(notches(3, 6)).toBe(1);
    expect(notches(6, 6)).toBe(1);
    expect(notches(6.1, 6)).toBe(2);
    expect(notches(18, 6)).toBe(2);
    expect(notches(18.1, 6)).toBe(3);
  });

  it('counts the steps to fall: struck, then recovering after each strike that leaves it standing', () => {
    // 100 struck 30, recovering 10: 70, 80 → 50, 60 → 30, 40 → 10, 20 → falls on the 5th strike.
    expect(fallsIn(100, 30, 10)).toBe(5);
    expect(fallsIn(100, 10, 10)).toBeNull();
    expect(fallsIn(5, 6, 10)).toBe(1);
  });
});
