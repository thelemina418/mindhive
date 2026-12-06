import { describe, expect, it } from 'vitest';
import { advance, fallen, fallsIn, front, notches, initialState, LILITH_HEART, strikes, type Cell, type GameState } from './engine';
import { D } from './num';

/** A game whose cells are set by hand (ground no play reaches from a new game), with `brood` bees. */
function crafted(cells: Record<string, Partial<Cell>>, brood = 20): GameState {
  const s = initialState(5);
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...s.map, cells: all }, hive: { ...s.hive, brood } };
}

describe('the strike (spec 02, The simulation, step 3)', () => {
  it('finds the front: the shell’s cells beside the hive’s', () => {
    // The hive holds 0,0 1,0 1,-1 0,1; beside them on the map (0,-1 and -1,1 fall off its edge) are seven cells.
    expect([...front(initialState(5))].sort()).toEqual(['-1,2', '0,2', '1,-2', '1,1', '2,-1', '2,-2', '2,0']);
  });

  it('splits 60/25/15 over the three best cells, ranked wide: shallowest, nearest to falling, then key', () => {
    // 100 bees: 35 soldiers strike 35 hold/s. Every front cell is depth 2;
    // 2,-1 is the nearest to falling, then 1,1, then the rest by key: "-1,2" first.
    const s = crafted({ '2,-1': { hold: D(10) }, '1,1': { hold: D(500) } }, 100);
    expect(strikes(s)).toEqual({ '2,-1': 35 * 0.6, '1,1': 35 * 0.25, '-1,2': 35 * 0.15 });
  });

  it('ranks shallower cells first, whatever their hold', () => {
    // Hold 2,0 (depth 2): 3,0 (depth 3) joins the front but ranks after every depth-2 cell.
    const s = crafted({ '2,0': { side: 'hive', hold: D(100) }, '3,0': { hold: D(1) } }, 100);
    expect(Object.keys(strikes(s))).not.toContain('3,0');
  });

  it('gives all of the strike to the only cell on the front', () => {
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5).map.cells)) cells[key] = { side: 'hive' };
    cells['14,0'] = { side: 'shell' };
    expect(strikes(crafted(cells, 100))).toEqual({ '14,0': 35 });
  });
});

/** The keys the hive holds. */
const held = (s: GameState): string[] => Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive');

/** Every cell the hive's but Lilith's heart, at `hold`. */
function besieged(hold: number): GameState {
  const cells: Record<string, Partial<Cell>> = {};
  for (const key of Object.keys(initialState(5).map.cells)) cells[key] = { side: 'hive', hold: D(100) };
  cells[LILITH_HEART] = { side: 'shell', hold: D(hold) };
  return crafted(cells, 100);
}

describe('strike, take and recover (spec 02, The simulation, steps 3–5)', () => {
  it('strikes a cell and lets it recover 0.2% of its full hold, in one step', () => {
    // 35 soldiers; 2,-1 (depth 2, full hold 675, recovering 1.35/s) is struck 21/s.
    const s = advance(crafted({ '2,-1': { hold: D(600) } }, 100), 1, 'focus');
    expect(s.map.cells['2,-1']!.hold.toNumber()).toBeCloseTo(600 - 21 + 1.35, 9);
  });

  it('recovers the shell’s cells up to their full hold and no further', () => {
    // 0 bees: nothing strikes. 2,0 at 600 gains 1.35; 2,-1 at 674.5 stops at 675.
    const s = advance(crafted({ '2,0': { hold: D(600) }, '2,-1': { hold: D(674.5) } }, 0), 1, 'focus');
    expect(s.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(601.35, 9);
    expect(s.map.cells['2,-1']!.hold.toNumber()).toBe(675);
  });

  it('takes a cell whose hold reaches 0, at the hive’s full hold', () => {
    const s = advance(crafted({ '2,-1': { hold: D(5) } }, 100), 1, 'focus');
    expect(s.map.cells['2,-1']).toMatchObject({ side: 'hive' });
    expect(s.map.cells['2,-1']!.hold.toNumber()).toBe(100);
  });

  it('grows the hive’s ground over an advance from a new game', () => {
    const start = initialState(5);
    const s = advance(start, 3600, 'focus');
    expect(held(s).length).toBeGreaterThan(held(start).length);
    for (const key of held(s)) if (!held(start).includes(key)) expect(s.map.cells[key]!.hold.toNumber()).toBe(100);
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
    const one = advance(initialState(5), 1800, 'focus');
    let many = initialState(5);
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
