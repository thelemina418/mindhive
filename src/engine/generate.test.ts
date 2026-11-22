import { describe, expect, it } from 'vitest';
import { cellsWithin, generateHive, HEART, keyOf, neighbours, ring, type CellState, type Hex, type Hive, type Planet } from './engine';
import { D, eq, type Num } from './num';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const OPENING = [HEART, A, B].map(keyOf);

type Sealed = Extract<CellState, { kind: 'sealed' }>;
const sealed = (hive: Hive): [Hex, Sealed][] =>
  cellsWithin(hive.maxRadius).flatMap((c) => {
    const s = hive.cells[keyOf(c)]!;
    return s.kind === 'sealed' ? [[c, s] as [Hex, Sealed]] : [];
  });
const sanctumOf = (hive: Hive, planet: Planet): Hex | undefined => sealed(hive).find(([, s]) => s.sanctum === planet)?.[0];
const adjacent = (a: Hex, b: Hex) => neighbours(a).some((n) => keyOf(n) === keyOf(b));

describe('generateHive', () => {
  it('gives the same hive for the same seed and swarm count', () => {
    for (const seed of SEEDS) {
      expect(generateHive(seed, 0)).toEqual(generateHive(seed, 0));
      expect(generateHive(seed, 3)).toEqual(generateHive(seed, 3));
    }
  });

  it('lays different seeds out differently', () => {
    const layouts = new Set(SEEDS.map((s) => JSON.stringify(sealed(generateHive(s, 0)).map(([c, x]) => [keyOf(c), x.sanctum, x.lock]))));
    expect(layouts.size).toBeGreaterThan(20);
  });

  it('keeps the Heart, A and B open, seals the rest of the arc and leaves the cells beyond it unmapped', () => {
    for (const seed of SEEDS) {
      const hive = generateHive(seed, 0);
      expect(Object.keys(hive.cells)).toHaveLength(91);
      expect(hive.maxRadius).toBe(2);
      expect(hive.cells[keyOf(HEART)]).toEqual({ kind: 'heart' });
      expect(hive.cells[keyOf(A)]).toEqual({ kind: 'open' });
      expect(hive.cells[keyOf(B)]).toEqual({ kind: 'open' });
      for (const c of cellsWithin(5)) {
        const kind = hive.cells[keyOf(c)]!.kind;
        if (OPENING.includes(keyOf(c))) continue;
        expect(kind).toBe(ring(c) <= 2 ? 'sealed' : 'unmapped');
      }
      expect(hive.contents).toEqual({});
      expect(hive.allowance).toEqual({ planets: { Sun: 1, Moon: 1 }, sigils: {} });
    }
  });

  it('places the ☿ and ♀ sanctums in ring 2, never on or beside an opening cell, and never beside each other', () => {
    for (const seed of SEEDS) {
      const hive = generateHive(seed, 0);
      const mercury = sanctumOf(hive, 'Mercury')!;
      const venus = sanctumOf(hive, 'Venus')!;
      expect(mercury).toBeDefined();
      expect(venus).toBeDefined();
      for (const s of [mercury, venus]) {
        expect(ring(s)).toBe(2);
        for (const o of [HEART, A, B]) expect(adjacent(s, o)).toBe(false);
      }
      expect(adjacent(mercury, venus)).toBe(false);
      expect(sealed(hive).filter(([, s]) => s.sanctum !== null)).toHaveLength(2);
    }
  });

  it('places ☿ on a ring-2 edge cell bordering two ring-1 cells, and ♀ on a corner bordering one', () => {
    const ringOneNeighbours = (c: Hex) => neighbours(c).filter((n) => ring(n) === 1).length;
    for (const seed of SEEDS) {
      for (const swarms of [0, 2]) {
        const hive = generateHive(seed, swarms);
        expect(ringOneNeighbours(sanctumOf(hive, 'Mercury')!)).toBe(2);
        expect(ringOneNeighbours(sanctumOf(hive, 'Venus')!)).toBe(1);
      }
    }
  });

  it('places the sanctums in cells chosen by the seed', () => {
    const cells = new Set(SEEDS.map((s) => keyOf(sanctumOf(generateHive(s, 0), 'Mercury')!)));
    expect(cells.size).toBeGreaterThan(1);
  });

  it('gives a planet passed as unsealed no sanctum, its cell an ordinary qliphah', () => {
    for (const seed of SEEDS) {
      const hive = generateHive(seed, 0, ['Mercury']);
      expect(sanctumOf(hive, 'Mercury')).toBeUndefined();
      expect(sanctumOf(hive, 'Venus')).toBeDefined();
      const none = generateHive(seed, 0, ['Mercury', 'Venus']);
      expect(sealed(none).every(([, s]) => s.sanctum === null)).toBe(true);
      expect(sealed(none)).toHaveLength(16);
    }
  });

  it('never locks ring 1 or a sanctum, and locks round(n/4) of ring 2’s ordinary qliphoth with Water, Air or Earth', () => {
    for (const seed of SEEDS) {
      for (const unsealed of [[], ['Mercury'], ['Mercury', 'Venus']] as Planet[][]) {
        const cells = sealed(generateHive(seed, 0, unsealed));
        expect(cells.filter(([c, s]) => ring(c) === 1 && s.lock !== null)).toEqual([]);
        expect(cells.filter(([, s]) => s.sanctum !== null && s.lock !== null)).toEqual([]);
        const ordinary = cells.filter(([c, s]) => ring(c) === 2 && s.sanctum === null);
        const locked = ordinary.filter(([, s]) => s.lock !== null);
        // 12 ring-2 cells less B and the sanctums: 9 → 2, 10 → 3 (2.5 rounds up), 11 → 3.
        expect(locked).toHaveLength(Math.round(ordinary.length / 4));
        expect(locked).toHaveLength({ 9: 2, 10: 3, 11: 3 }[ordinary.length]!);
        for (const [, s] of locked) expect(['Water', 'Air', 'Earth']).toContain(s.lock);
      }
    }
  });

  it('uses every Nigredo lock element across seeds', () => {
    const elements = new Set(SEEDS.flatMap((s) => sealed(generateHive(s, 0)).map(([, x]) => x.lock)));
    expect([...elements].sort()).toEqual(['Air', 'Earth', 'Water', null].sort());
  });

  it('reads resistance from Nigredo’s table: ring 1 1 000, ring 2 18 000, ♀ 18 000, ☿ 24 000, ×1.5 per swarm', () => {
    const near = (x: Num, y: number) => x.sub(D(y)).abs().lt(1e-6);
    for (const seed of SEEDS.slice(0, 20)) {
      for (const [swarms, factor] of [[0, 1], [1, 1.5], [2, 2.25]] as const) {
        const cells = sealed(generateHive(seed, swarms));
        for (const [c, s] of cells) {
          const expected = s.sanctum === 'Mercury' ? 24_000 : s.sanctum === 'Venus' ? 18_000 : ring(c) === 1 ? 1_000 : 18_000;
          expect(near(s.resistance, expected * factor)).toBe(true);
        }
      }
    }
  });

  it('gives an unsealed planet’s cell the ordinary ring-2 resistance', () => {
    const hive = generateHive(SEEDS[0]!, 0);
    const mercury = keyOf(sanctumOf(hive, 'Mercury')!);
    const after = generateHive(SEEDS[0]!, 1, ['Mercury']).cells[mercury] as Sealed;
    expect(after.sanctum).toBeNull();
    expect(eq(after.resistance, 27_000)).toBe(true);
  });
});
