import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { advance, allowance, deploySite, strikes, type GameState } from './engine';
import { D } from './num';
import { crafted } from './ground.test-helper';
import { planned } from './plan-edits.test-helper';

describe('a fort at work (spec 04, Buildings)', () => {
  it('quickens recovery ×4 on its cell and the held cells beside it', () => {
    // No bees: recovery 0.3/s, ×4 by the fort on 1,0 is 1.2/s. 2,0 beside it is pushed 0.691796875/s (push.test.ts).
    // 1,0 itself is pushed by 2,-1 and 1,1 (depth 2, 0.1203125/s each), so it gains.
    const cells = { '2,0': { side: 'hive' as const, hold: D(99) }, '1,0': { hold: D(50) } };
    const s = advance({ ...crafted(cells, 0), buildings: { '1,0': 'fort' as const } }, 1, 'focus');
    expect(s.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(99 + 1.2 - 0.691796875, 7);
    expect(s.map.cells['1,0']!.hold.toNumber()).toBeCloseTo(50 + 1.2 - 2 * 0.1203125, 7);
    // Without it, 2,0 loses more ground to the push.
    expect(advance(crafted(cells, 0), 1, 'focus').map.cells['2,0']!.hold.toNumber()).toBeCloseTo(99 + 0.3 - 0.691796875, 7);
  });

  it('leaves a held cell not beside it at the guard’s recovery', () => {
    // 0,1 is two cells from the fort on 1,-1.
    const cells = { '0,1': { hold: D(50) } };
    const s = advance({ ...crafted(cells, 0), buildings: { '1,-1': 'fort' as const } }, 1, 'focus');
    expect(s.map.cells['0,1']!.hold.toNumber()).toBeCloseTo(advance(crafted(cells, 0), 1, 'focus').map.cells['0,1']!.hold.toNumber(), 9);
  });

  it('makes a cell beside it holdable that wasn’t, so the soldiers strike it', () => {
    // 20 bees, 7 soldiers: 2,0 as the hive's would recover 0.3 × (1 + 7/4/3) = 0.475/s against 0.6918/s
    // of push (push.test.ts). A fort on 1,0 makes it 1.9/s.
    const s = crafted({ '2,0': { hold: D(1) } }, 20);
    expect(Object.keys(strikes(s))).not.toContain('2,0');
    expect(Object.keys(strikes({ ...s, buildings: { '1,0': 'fort' } }))).toContain('2,0');
  });
});

describe('buildings lost with their ground (spec 04, Buildings)', () => {
  // No bees: 2,0 recovers 0.3/s against 0.6918/s of push, so at hold 0.1 it is lost in the first step.
  // The fort on 1,-1 is not beside it, and spends the allowance with the comb. A hand-made front and its
  // buildings, which no play reaches; the plan, `comb` alone unless given, is set by its own edits.
  const losing = (hold: number, kinds: readonly ('comb' | 'fort')[] = ['comb']): GameState =>
    planned({ ...crafted({ '2,0': { side: 'hive', hold: D(hold) } }, 0), buildings: { '2,0': 'comb', '1,-1': 'fort' } }, kinds);

  it('loses the building, counted by kind, and frees its points', () => {
    const s = advance(losing(0.1, []), 1, 'focus');
    expect(s.map.cells['2,0']!.side).toBe('shell');
    expect(s.buildings).toEqual({ '1,-1': 'fort' });
    expect(s.hive.buildingsLost).toEqual({ comb: 1, fort: 0, spur: 0, nectary: 0 });
    expect(allowance(s)).toEqual({ used: 2, total: 3 });
  });

  it('redeploys into the points freed', () => {
    // The allowance was spent; the plan's comb was waiting on points, and stands on the step its ground is lost.
    const s = advance({ ...losing(0.1), honey: D(1000) }, 1, 'focus');
    expect(s.hive.deployed).toEqual({ comb: 1, fort: 0, spur: 0, nectary: 0 });
    expect(Object.values(s.buildings).sort()).toEqual(['comb', 'fort']);
    expect(s.buildings['2,0']).toBeUndefined();
  });

  it('gives the same state for many small advances as for one large one across a loss', () => {
    // Lost after about 13 steps at 0.39/s net, then the comb redeploys.
    const start = { ...losing(5), honey: D(1000) };
    const one = advance(start, 40, 'focus');
    let many = start;
    for (let t = 0; t < 40; t += 0.7) many = advance(many, Math.min(0.7, 40 - t), 'focus');
    expect(one.hive.buildingsLost.comb).toBe(1);
    expect(one.hive.deployed.comb).toBe(1);
    expect(many.buildings).toEqual(one.buildings);
    expect(many.hive).toEqual(one.hive);
    expect(many.map.cells).toEqual(one.map.cells);
    expect(many.honey.eq(one.honey)).toBe(true);
  });
});

describe('where a fort deploys (spec 04, deploySite)', () => {
  // The hive holds the Heart's three cells on the map and 2,0: its front is 0,1 1,-1 (pushed 0.3609/s each),
  // 1,0 (0.2406/s) and 2,0 (0.6918/s).
  const front = (): GameState => crafted({ '2,0': { side: 'hive', hold: D(100) } });

  it('takes the free hive front cell with the most push back on it', () => {
    expect(deploySite(front(), 'fort')).toBe('2,0');
    // A fort on 1,0 covers every front cell: still the hardest pressed.
    expect(deploySite({ ...front(), buildings: { '1,0': 'fort' } }, 'fort')).toBe('2,0');
  });

  it('prefers a cell no fort covers, ties toward the rally marker, then by key', () => {
    // A fort on 3,0 covers 2,0 (pushed 0.5414/s now): the uncovered 0,1 and 1,-1 tie at 0.3609/s.
    const s = { ...crafted({ '2,0': { side: 'hive', hold: D(100) }, '3,0': { side: 'hive', hold: D(100) } }), buildings: { '3,0': 'fort' as const } };
    expect(deploySite(s, 'fort')).toBe('0,1');
    expect(deploySite(acted(s, { type: 'setRally', rally: '2,-2', at: 0 }), 'fort')).toBe('1,-1');
  });

  it('never takes a cell off the front, or one with a building', () => {
    const s = { ...front(), buildings: { '2,0': 'comb' as const, '0,1': 'comb' as const, '1,-1': 'comb' as const, '1,0': 'comb' as const } };
    expect(deploySite(s, 'fort')).toBeNull();
  });
});
