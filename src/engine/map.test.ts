import { describe, expect, it } from 'vitest';
import { depthOf, distance, groundOf, HEART, heartOf, hexDistance, initialState, layOut, mapCells, neighbours, shellById, shellOf, TUNING } from './engine';
import { rectangle } from './formation';
import { FORMATIONS } from './formations';
import { LILITH, LILITH_HEART } from './ground.test-helper';
import { eq } from './num';

const NEAR_HEART = ['1,0', '1,-1', '0,1'];

describe("Lilith's map (spec 02, The map and Formations)", () => {
  it('is the shell’s formation: 58 cells, the Heart at the origin and its heart at the hook’s tip', () => {
    const cells = mapCells(LILITH);
    expect(cells).toHaveLength(58);
    expect(cells.map((c) => c.key).sort()).toEqual([...FORMATIONS.lilith.cells].sort());
    expect(LILITH_HEART).toBe('10,2');
    expect(cells.some((c) => c.key === HEART)).toBe(true);
    // The slit's gap is not on the map: no cell is laid out on it.
    expect(Object.keys(initialState(1, 'lilith').map.cells)).not.toContain('3,0');
    expect(Object.keys(initialState(1, 'lilith').map.cells)).toHaveLength(58);
  });

  it('measures depth in cells from the Heart along the ground, never across a gap', () => {
    expect(depthOf(LILITH, HEART)).toBe(0);
    for (const k of NEAR_HEART) expect(depthOf(LILITH, k)).toBe(1);
    expect(depthOf(LILITH, '2,1')).toBe(3);
    // Round the slit: 5 cells straight, 7 along the ground.
    expect(hexDistance('5,0', HEART)).toBe(5);
    expect(depthOf(LILITH, '5,0')).toBe(7);
    expect(depthOf(LILITH, LILITH_HEART)).toBe(17);
    expect(hexDistance(LILITH_HEART, HEART)).toBe(12);
  });

  it('puts nothing beside a cell across a gap', () => {
    expect(neighbours(LILITH, '2,0')).not.toContain('3,0');
    expect([...neighbours(LILITH, '2,0')].sort()).toEqual(['1,0', '1,1', '2,-1', '2,1', '3,-1'].sort());
  });

  it('measures the distance between two cells along the ground, the same both ways', () => {
    expect(distance(LILITH, '2,0', '5,0')).toBe(distance(LILITH, '5,0', '2,0'));
    expect(distance(LILITH, '2,0', '5,0')).toBeGreaterThan(hexDistance('2,0', '5,0'));
    expect(distance(LILITH, '5,0', HEART)).toBe(depthOf(LILITH, '5,0'));
    expect(distance(LILITH, LILITH_HEART, LILITH_HEART)).toBe(0);
  });

  it('gives the same map for the same seed, the shell’s deposits fixed as played on every seed (#344)', () => {
    expect(initialState(42, 'lilith').map).toEqual(initialState(42, 'lilith').map);
    const yields = (seed: number) => Object.values(initialState(seed, 'lilith').map.cells).map((c) => c.yield);
    expect(yields(42)).toEqual(yields(43));
    expect(initialState(42, 'lilith').map.seed).toBe(42);
  });

  it('starts a new game holding exactly the Heart and the cells beside it, every other cell the shell’s at full hold', () => {
    const { cells } = initialState(7, 'lilith').map;
    const held = Object.entries(cells).filter(([, c]) => c.side === 'hive').map(([k]) => k);
    expect(held.sort()).toEqual([HEART, ...NEAR_HEART].sort());
    for (const k of held) expect(eq(cells[k]!.hold, 100)).toBe(true);
    // Lilith as played (#344): 4,000 × 1.27^depth (#622); round the slit, depth 7, not 5; the shell's heart, depth 17, ×1.25.
    expect(cells['2,1']!.hold.toNumber()).toBeCloseTo(4000 * 1.27 ** 3);
    expect(cells['5,0']!.hold.toNumber()).toBeCloseTo(4000 * 1.27 ** 7);
    expect(cells[LILITH_HEART]!.hold.toNumber()).toBeCloseTo(4000 * 1.27 ** 17 * 1.25, 6);
  });
});

describe('a shell that rolls its deposits (spec 02, The map; Gamaliel)', () => {
  const GAMALIEL = shellById('gamaliel');
  const heart = heartOf(GAMALIEL);
  /** The shell's cells that roll: every cell but its heart and the Heart's and those beside it. */
  const rolling = mapCells(GAMALIEL).filter((p) => p.key !== heart && depthOf(GAMALIEL, p.key) >= 2).map((p) => p.key);

  it('gives the same deposits for the same seed, and others for another', () => {
    const yields = (seed: number) => Object.values(layOut(seed, GAMALIEL).cells).map((c) => c.yield);
    expect(yields(42)).toEqual(yields(42));
    expect(yields(42)).not.toEqual(yields(43));
  });

  it('rolls deposits near 5% ×8 and 13% ×4, never on the hearts or the cells beside the Heart', () => {
    const counts = { 1: 0, 4: 0, 8: 0 };
    const seeds = 1000;
    for (let seed = 0; seed < seeds; seed++) {
      const { cells } = layOut(seed, GAMALIEL);
      for (const [k, c] of Object.entries(cells)) {
        if (rolling.includes(k)) counts[c.yield] += 1;
        else expect(c.yield).toBe(1);
      }
    }
    const rolled = seeds * rolling.length;
    expect(counts[8] / rolled).toBeGreaterThan(0.045);
    expect(counts[8] / rolled).toBeLessThan(0.055);
    expect(counts[4] / rolled).toBeGreaterThan(0.124);
    expect(counts[4] / rolled).toBeLessThan(0.136);
  });
});

describe('the deposit odds', () => {
  it('reads its deposit odds and starting holds from TUNING', () => {
    expect(TUNING.deposits).toEqual({ x8: 0.05, x4: 0.13 });
    expect(TUNING.holds).toEqual({ shell: 17000, shellHeart: 1, hive: 100 });
    // Lilith's entries in the ladder's holds table (Propylaia's first).
    expect([TUNING.ladder.holds[1], TUNING.ladder.growth[1]]).toEqual([0.4489, 1.2253]);
  });
});

describe('an attempt saved on the rectangle before #304 (spec 02, Formations)', () => {
  // The shell's ground as it was: 15 columns by 9 rows (`RECTANGLES_BEFORE_304`).
  const RECTANGLE = groundOf(LILITH, Object.fromEntries(rectangle(15, 9).cells.map((key) => [key, {}])));
  const saved = { ...initialState(5, 'lilith'), map: layOut(5, RECTANGLE) };

  it('plays on from the map’s own cells: the shell’s rectangle of 15 by 9, its heart at its last column', () => {
    expect(RECTANGLE).not.toBe(LILITH);
    expect(mapCells(RECTANGLE)).toHaveLength(135);
    expect(heartOf(RECTANGLE)).toBe('14,0');
    expect(Object.keys(saved.map.cells)).toHaveLength(135);
    expect(shellOf(saved)).toBe(RECTANGLE);
    expect(heartOf(shellOf(saved))).toBe('14,0');
    // On a full rectangle depth along the ground is the straight distance, as before.
    for (const { key } of mapCells(RECTANGLE)) expect(depthOf(RECTANGLE, key)).toBe(hexDistance(key, HEART));
  });

  it('reads the formation for a map laid out on it', () => {
    expect(shellOf(initialState(5, 'lilith'))).toBe(LILITH);
    expect(groundOf(LILITH, initialState(5, 'lilith').map.cells)).toBe(LILITH);
  });
});
