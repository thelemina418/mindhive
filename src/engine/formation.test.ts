import { describe, expect, it } from 'vitest';
import { hexDistance as distance, HEART, SHELLS } from './engine';
import { art, cellPxAtFit, depthsOn, drawn, flaw, GLANCE, rectangle as grid, type Formation } from './formation';
import { FORMATIONS, NAAMAH, NAAMAH_DOOR } from './formations';
import { gapLines, numberedFormation } from './numbered-formation';

/** A shell's grid as built before #304, as a formation: her rectangle, the Heart and her heart. */
const rectangle = (id: 'lilith' | 'ghagsheblah' | 'choronzon'): Formation => {
  const [columns, rows] = { lilith: [15, 9], ghagsheblah: [25, 15], choronzon: [41, 23] }[id];
  return grid(columns!, rows!);
};

describe('a formation drawn as hex art (spec 02, Formations)', () => {
  const u = drawn([
    ' o o . o o', //
    'H o . . o o',
    ' o o o o @',
  ]);

  it('puts the Heart at the origin and reads each cell by its row and half-cell offset', () => {
    expect(u.hiveHeart).toBe(HEART);
    expect(u.cells).toHaveLength(13);
    expect(u.cells).toEqual(expect.arrayContaining([HEART, '1,-1', '1,0', '0,1', '4,0']));
    expect(u.shellHeart).toBe('4,1');
  });

  it('measures depth along the ground, never across a gap', () => {
    const depths = depthsOn(u);
    // Straight across the gap, '4,0' and '4,-1' are 4 cells from the Heart; along the ground the hive goes round below.
    expect([distance(HEART, '4,0'), distance(HEART, '4,-1')]).toEqual([4, 4]);
    expect([depths.get('4,0'), depths.get('4,-1')]).toEqual([5, 6]);
    expect(depths.get('2,-1')).toBe(2);
    for (const [key, depth] of depths) expect(depth).toBeGreaterThanOrEqual(distance(HEART, key));
  });

  it('draws back to the same formation', () => {
    expect(drawn(art(u))).toEqual(u);
    for (const f of Object.values(FORMATIONS)) expect(drawn(art(f))).toEqual(f);
  });

  it('refuses a slip in the drawing', () => {
    expect(() => drawn(['H o  o @'])).toThrow(/offset/);
    expect(() => drawn(['o o @'])).toThrow(/no Heart/);
    expect(() => drawn(['H o o'])).toThrow(/no shell heart/);
    expect(() => drawn(['H @ @'])).toThrow(/two shell hearts/);
    expect(() => drawn(['H o x @'])).toThrow(/is not/);
  });
});

describe('the rules every formation keeps (`flaw`)', () => {
  it('finds ground no path reaches: no island', () => {
    expect(flaw(drawn([' o o', 'H o . o @', ' o o']))).toMatch(/no path/);
  });

  it("finds the Heart's ground beside it other than its three cells east", () => {
    expect(flaw(drawn([' o o', 'H o o @']))).toMatch(/three cells east/);
    expect(flaw(drawn(['o o o', ' H o o @', 'o o o']))).toMatch(/three cells east/);
  });

  it('finds a formation too large to read at a glance', () => {
    expect(flaw(rectangle('ghagsheblah'))).toMatch(/px at fit/);
  });
});

describe('the glance (`GLANCE`)', () => {
  it('fits the rectangles as the map measured them at 1280 × 800: Lilith 57 px a cell, Gha’agsheblah 35, Choronzon 22', () => {
    expect(cellPxAtFit(rectangle('lilith'))).toBeCloseTo(57.3, 0);
    expect(cellPxAtFit(rectangle('ghagsheblah'))).toBeCloseTo(35.2, 0);
    expect(cellPxAtFit(rectangle('choronzon'))).toBeCloseTo(21.7, 0);
    expect(GLANCE.cellPx).toBe(44);
  });
});

describe('the named formations (`FORMATIONS`)', () => {
  it('draws one for each named shell from Lilith to Thaumiel, each keeping every rule', () => {
    expect(Object.keys(FORMATIONS)).toEqual(SHELLS.map((s) => s.id));
    for (const [id, f] of Object.entries(FORMATIONS)) expect(flaw(f), id).toBeNull();
  });

  it('gives Lilith 50 to 70 cells, fewer than her 135 today', () => {
    expect(FORMATIONS.lilith.cells.length).toBeGreaterThanOrEqual(50);
    expect(FORMATIONS.lilith.cells.length).toBeLessThanOrEqual(70);
  });

  it('gives each shell her own formation', () => {
    const drawings = Object.values(FORMATIONS).map((f) => art(f).join('\n'));
    expect(new Set(drawings).size).toBe(drawings.length);
  });

  it('has gaps inside its outline on every shell: no named formation is a rectangle', () => {
    for (const [id, f] of Object.entries(FORMATIONS)) expect(art(f).join('').includes(' o'), id).toBe(true);
  });
});

describe("Naamah's formation (`NAAMAH`; #305)", () => {
  it('keeps every rule, draws back to itself, her court deposit with it, and is first on the ladder', () => {
    expect(flaw(NAAMAH)).toBeNull();
    expect(drawn(art(NAAMAH))).toEqual(NAAMAH);
    expect(NAAMAH.deposits).toEqual({ '3,-2': 4 });
    expect(FORMATIONS.naamah).toBe(NAAMAH);
  });

  it('refuses a fixed deposit beside the Heart', () => {
    expect(flaw(drawn([' 4 o', 'H o o @', ' o o']))).toMatch(/fixed deposit/);
  });

  it('is small, her heart shallower than Lilith’s: 20 to 35 cells, her heart 5 to 9 deep', () => {
    const depths = depthsOn(NAAMAH);
    expect(NAAMAH.cells.length).toBeGreaterThanOrEqual(20);
    expect(NAAMAH.cells.length).toBeLessThanOrEqual(35);
    expect(depths.get(NAAMAH.shellHeart)).toBeGreaterThanOrEqual(5);
    expect(depths.get(NAAMAH.shellHeart)).toBeLessThanOrEqual(9);
    expect(depths.get(NAAMAH.shellHeart)).toBeLessThan(depthsOn(FORMATIONS.lilith).get(FORMATIONS.lilith.shellHeart)!);
  });

  it('has one door: a pass one cell wide, without which no path reaches her heart', () => {
    const shut = { ...NAAMAH, cells: NAAMAH.cells.filter((k) => k !== NAAMAH_DOOR) };
    expect(depthsOn(shut).has(NAAMAH.shellHeart)).toBe(false);
  });

  it('hangs a gap before her heart, so the hive goes round it', () => {
    expect(depthsOn(NAAMAH).get(NAAMAH.shellHeart)).toBeGreaterThan(distance(HEART, NAAMAH.shellHeart));
  });
});

describe('the numbered formations (`numberedFormation`)', () => {
  const SEEDS = Array.from({ length: 60 }, (_, i) => i);
  const PLACES = [11, 12, 14, 17, 20, 40, 1000];

  it('is the same for the same seed and place, and another for another seed', () => {
    expect(numberedFormation(7, 12)).toEqual(numberedFormation(7, 12));
    expect(numberedFormation(7, 12)).not.toEqual(numberedFormation(8, 12));
  });

  it('keeps every rule on every seed and place: no island, the Heart’s three cells east, the glance', () => {
    for (const place of PLACES) for (const seed of SEEDS) expect(flaw(numberedFormation(seed, place)), `${place}/${seed}`).toBeNull();
  });

  it('puts her heart on the deepest ground', () => {
    for (const seed of SEEDS) {
      const f = numberedFormation(seed, 14);
      const depths = depthsOn(f);
      expect(depths.get(f.shellHeart)).toBe(Math.max(...depths.values()));
    }
  });

  it('adds a gap line every third shell up to four, then grows only in holds and prices', () => {
    expect([11, 13, 14, 16, 17, 20, 1000].map(gapLines)).toEqual([2, 2, 3, 3, 4, 4, 4]);
    expect(numberedFormation(3, 20)).toEqual(numberedFormation(3, 1000));
  });

  it('grows harder by formation, not area: her heart lies deeper as gap lines are added, on about as much ground', () => {
    const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
    const deep = (place: number) => median(SEEDS.map((s) => numberedFormation(s, place)).map((f) => depthsOn(f).get(f.shellHeart)!));
    const size = (place: number) => median(SEEDS.map((s) => numberedFormation(s, place).cells.length));
    expect(deep(14)).toBeGreaterThan(deep(11));
    expect(deep(17)).toBeGreaterThan(deep(14));
    expect(size(17)).toBeLessThanOrEqual(size(11));
    for (const place of PLACES) for (const seed of SEEDS) expect(numberedFormation(seed, place).cells.length, `${place}/${seed}`).toBeGreaterThanOrEqual(80);
  });
});
