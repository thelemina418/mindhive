import { describe, expect, it } from 'vitest';
import { depthOf, HEART, initialState, mapCells, TUNING } from './engine';
import { LILITH, LILITH_HEART } from './ground.test-helper';
import { eq } from './num';

const NEAR_HEART = ['1,0', '1,-1', '0,1'];

describe("Lilith's map (spec 02, The map)", () => {
  it('has 135 cells, 15 columns by 9 rows, the Heart at column 0 row 4 and Lilith’s heart at column 14 row 4', () => {
    const cells = mapCells(LILITH);
    expect(cells).toHaveLength(135);
    const at = (col: number, row: number) => cells.find((c) => c.col === col && c.row === row)?.key;
    expect(at(0, 4)).toBe(HEART);
    expect(at(14, 4)).toBe(LILITH_HEART);
    expect(new Set(cells.map((c) => c.col)).size).toBe(15);
    expect(new Set(cells.map((c) => c.row)).size).toBe(9);
  });

  it('measures depth in cells from the Heart', () => {
    expect(depthOf(HEART)).toBe(0);
    for (const k of NEAR_HEART) expect(depthOf(k)).toBe(1);
    expect(depthOf(LILITH_HEART)).toBe(14);
    expect(depthOf('2,1')).toBe(3);
  });

  it('gives the same map and deposits for the same seed, and others for another', () => {
    expect(initialState(42).map).toEqual(initialState(42).map);
    const yields = (seed: number) => Object.values(initialState(seed).map.cells).map((c) => c.yield);
    expect(yields(42)).not.toEqual(yields(43));
    expect(initialState(42).map.seed).toBe(42);
  });

  it('rolls deposits near 5% ×8 and 13% ×4, never on the hearts or the cells beside the Heart', () => {
    const counts = { 1: 0, 4: 0, 8: 0 };
    const seeds = 400;
    for (let seed = 0; seed < seeds; seed++) {
      const { cells } = initialState(seed).map;
      for (const k of [HEART, LILITH_HEART, ...NEAR_HEART]) expect(cells[k]!.yield).toBe(1);
      for (const [k, c] of Object.entries(cells)) if (![HEART, LILITH_HEART, ...NEAR_HEART].includes(k)) counts[c.yield] += 1;
    }
    const rolled = seeds * 130;
    expect(counts[8] / rolled).toBeGreaterThan(0.045);
    expect(counts[8] / rolled).toBeLessThan(0.055);
    expect(counts[4] / rolled).toBeGreaterThan(0.124);
    expect(counts[4] / rolled).toBeLessThan(0.136);
  });

  it('starts a new game holding exactly the Heart and the cells beside it, every other cell the shell’s at full hold', () => {
    const { cells } = initialState(7).map;
    const held = Object.entries(cells).filter(([, c]) => c.side === 'hive').map(([k]) => k);
    expect(held.sort()).toEqual([HEART, ...NEAR_HEART].sort());
    for (const k of held) expect(eq(cells[k]!.hold, 100)).toBe(true);
    // 4000 × 1.25^depth: depth 3 is 7 812.5, and Lilith's heart, depth 14, ×6.
    expect(cells['2,1']!.hold.toNumber()).toBeCloseTo(7_812.5);
    expect(cells[LILITH_HEART]!.hold.toNumber() / (4000 * 1.25 ** 14 * 6)).toBeCloseTo(1, 12);
  });

  it('reads its deposit odds and starting holds from TUNING', () => {
    expect(TUNING.deposits).toEqual({ x8: 0.05, x4: 0.13 });
    expect(TUNING.holds).toEqual({ shell: 4000, growth: 1.25, shellHeart: 6, hive: 100 });
  });
});
