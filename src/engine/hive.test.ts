import { describe, expect, it } from 'vitest';
import { cellsWithin, FIRST_SEED, generateHive, HEART, initialState, keyOf, neighbours, reachable, ring, shortestChain, type Hex } from './engine';
import { eq } from './num';

/** The opening hive's cells grouped by state, read through the public shapes. */
function byState() {
  const { hive } = initialState();
  const of = (kind: string) => cellsWithin(5).filter((c) => hive.cells[keyOf(c)]!.kind === kind);
  return { hive, heart: of('heart'), open: of('open'), sealed: of('sealed'), unmapped: of('unmapped') };
}

describe('the opening hive', () => {
  it('holds a state for every cell up to radius 5, 91 in all', () => {
    expect(Object.keys(initialState().hive.cells)).toHaveLength(91);
  });

  it('has the Heart at the centre', () => {
    expect(byState().heart).toEqual([HEART]);
  });

  it('has exactly two open cells: A on ring 1 and B on ring 2, with A adjacent to the Heart and to B', () => {
    const { open } = byState();
    expect(open).toHaveLength(2);
    const a = open.find((c) => ring(c) === 1)!;
    const b = open.find((c) => ring(c) === 2)!;
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(neighbours(a)).toContainEqual(HEART);
    expect(neighbours(a)).toContainEqual(b);
  });

  it('puts B directly behind A, so A lies between the Heart and B', () => {
    const { open } = byState();
    const a = open.find((c) => ring(c) === 1)!;
    const b = open.find((c) => ring(c) === 2)!;
    expect(b).toEqual({ q: 2 * a.q, r: 2 * a.r });
  });

  it('is the same every time', () => {
    expect(initialState().hive).toEqual(initialState().hive);
  });

  it('is generated from the first seed by default, or from the seed given, before any swarm', () => {
    expect(initialState().seed).toBe(FIRST_SEED);
    expect(initialState().swarms).toBe(0);
    expect(initialState().hive).toEqual(generateHive(FIRST_SEED, 0));
    expect(initialState(42).seed).toBe(42);
    expect(initialState(42).hive).toEqual(generateHive(42, 0));
  });

  it('seals every other ring-1 and ring-2 cell as a qliphah', () => {
    const { sealed } = byState();
    expect(sealed).toHaveLength(6 + 12 - 2);
    expect(sealed.every((c) => ring(c) === 1 || ring(c) === 2)).toBe(true);
  });

  it('leaves rings 3 to 5 unmapped', () => {
    const { unmapped } = byState();
    expect(unmapped).toHaveLength(18 + 24 + 30);
    expect(unmapped.every((c) => ring(c) >= 3)).toBe(true);
  });

  it('draws the map out to a max radius of 2 for the current arc', () => {
    expect(initialState().hive.maxRadius).toBe(2);
  });

  it('grants an allowance of ☉ 1 and ☽ 1, with nothing placed', () => {
    const { hive } = byState();
    expect(hive.allowance.planets).toEqual({ Sun: 1, Moon: 1 });
    expect(hive.allowance.sigils).toEqual({});
    expect(hive.contents).toEqual({});
  });

  it('starts the Tide store at zero', () => {
    expect(eq(initialState().tide, 0)).toBe(true);
  });
});

describe('hex geometry', () => {
  it('lists neighbours in the fixed order E, NE, NW, W, SW, SE', () => {
    expect(neighbours(HEART)).toEqual([
      { q: 1, r: 0 },
      { q: 1, r: -1 },
      { q: 0, r: -1 },
      { q: -1, r: 0 },
      { q: -1, r: 1 },
      { q: 0, r: 1 },
    ]);
  });

  it('measures ring as hex distance from the Heart', () => {
    expect(ring(HEART)).toBe(0);
    expect(ring({ q: 2, r: -1 })).toBe(2);
    expect(ring({ q: -3, r: 3 })).toBe(3);
    expect(ring({ q: 1, r: 4 })).toBe(5);
  });

  it('counts 1, 7, 19, 37, 61, 91 cells within radius 0 to 5', () => {
    expect([0, 1, 2, 3, 4, 5].map((r) => cellsWithin(r).length)).toEqual([1, 7, 19, 37, 61, 91]);
  });
});

describe('searching the hive', () => {
  const allowed = (...cells: Hex[]) => {
    const keys = new Set(cells.map(keyOf));
    return (c: Hex) => keys.has(keyOf(c));
  };

  it('finds the shortest chain to a cell through passable cells, both ends included', () => {
    // From (2,0) to the Heart, through (1,0); the Heart itself need not pass.
    expect(shortestChain({ q: 2, r: 0 }, HEART, allowed({ q: 1, r: 0 }))).toEqual([{ q: 2, r: 0 }, { q: 1, r: 0 }, HEART]);
  });

  it('breaks ties between equal chains by the direction order E, NE, NW, W, SW, SE', () => {
    // From (1,1), (1,0) is NW of it and (0,1) is W of it; both lie next to the Heart.
    const from = { q: 1, r: 1 };
    expect(shortestChain(from, HEART, allowed({ q: 1, r: 0 }, { q: 0, r: 1 }))).toEqual([from, { q: 1, r: 0 }, HEART]);
  });

  it('finds no chain when the passable cells do not reach', () => {
    expect(shortestChain({ q: 2, r: 0 }, HEART, allowed())).toBeNull();
  });

  it('lists every cell reachable through passable cells, the start first, in the order met', () => {
    const row = [{ q: 1, r: 0 }, { q: 2, r: 0 }, { q: 3, r: 0 }];
    expect(reachable({ q: 2, r: 0 }, allowed(...row))).toEqual([{ q: 2, r: 0 }, { q: 3, r: 0 }, { q: 1, r: 0 }]);
  });
});
