import { describe, expect, it } from 'vitest';
import { cellsWithin, generateHive, HEART, keyOf, neighbours, ring, type CellState, type Hex, type Hive, type Planet } from './engine';
import { D, eq, type Num } from './num';
import { TUNING } from './catalogue';
import { SATURN_JELLY } from './saturn.test-helper';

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

  it('reads resistance from Nigredo’s table, ring 1 1 000, ring 2 8 000, ♀ 42 000, ☿ 24 000, then Albedo’s ring 1 1 000, ring 2 53 500, ♀ 18 000, ☿ 24 000, × swarmFactor per swarm', () => {
    const near = (x: Num, y: number) => x.sub(D(y)).abs().lt(1e-6);
    for (const seed of SEEDS.slice(0, 20)) {
      const f = TUNING.conquest.swarmFactor;
      for (const [swarms, factor] of [[0, 1], [1, f], [2, f * f]] as const) {
        // The first hive is Nigredo's; a swarmed one is Albedo's, whose ring 2 #136 raised to 48 000, #186 to 56 000 and its
        // pace fixes set at 53 500, with ☿ and ♀ kept at 24 000 and 18 000; its ring 3 is checked below.
        const [ring2, venus] = swarms === 0 ? [8_000, 42_000] : [53_500, 18_000];
        const cells = sealed(generateHive(seed, swarms)).filter(([c]) => ring(c) <= 2);
        for (const [c, s] of cells) {
          const expected = s.sanctum === 'Mercury' ? 24_000 : s.sanctum === 'Venus' ? venus : ring(c) === 1 ? 1_000 : ring2;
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
    expect(eq(after.resistance, 53_500 * TUNING.conquest.swarmFactor)).toBe(true);
  });

  describe('in Albedo', () => {
    it('maps rings 1 to 3 and leaves ring 4 and beyond unmapped', () => {
      for (const seed of SEEDS) {
        const hive = generateHive(seed, 1);
        expect(hive.maxRadius).toBe(3);
        for (const c of cellsWithin(5)) {
          if (OPENING.includes(keyOf(c))) continue;
          expect(hive.cells[keyOf(c)]!.kind).toBe(ring(c) <= 3 ? 'sealed' : 'unmapped');
        }
      }
    });

    it('places the ♂ sanctum on a ring-3 edge cell bordering two ring-2 cells, never beside an opening cell or another sanctum', () => {
      const ringTwoNeighbours = (c: Hex) => neighbours(c).filter((n) => ring(n) === 2).length;
      const cells = new Set<string>();
      for (const seed of SEEDS) {
        for (const swarms of [1, 3]) {
          const hive = generateHive(seed, swarms);
          const mars = sanctumOf(hive, 'Mars')!;
          expect(mars).toBeDefined();
          expect(ring(mars)).toBe(3);
          expect(ringTwoNeighbours(mars)).toBe(2);
          for (const o of [HEART, A, B]) expect(adjacent(mars, o)).toBe(false);
          for (const p of ['Mercury', 'Venus'] as const) expect(adjacent(mars, sanctumOf(hive, p)!)).toBe(false);
          expect(hive.sanctums.Mars).toBe(keyOf(mars));
          cells.add(keyOf(mars));
        }
      }
      expect(cells.size).toBeGreaterThan(1);
    });

    it('places the ♃ sanctum on a ring-3 corner cell bordering one ring-2 cell, never beside an opening cell or another sanctum', () => {
      const ringTwoNeighbours = (c: Hex) => neighbours(c).filter((n) => ring(n) === 2).length;
      const cells = new Set<string>();
      for (const seed of SEEDS) {
        for (const swarms of [1, 3]) {
          const hive = generateHive(seed, swarms);
          const jupiter = sanctumOf(hive, 'Jupiter')!;
          expect(jupiter).toBeDefined();
          expect(ring(jupiter)).toBe(3);
          expect(ringTwoNeighbours(jupiter)).toBe(1);
          for (const o of [HEART, A, B]) expect(adjacent(jupiter, o)).toBe(false);
          for (const p of ['Mercury', 'Venus', 'Mars'] as const) expect(adjacent(jupiter, sanctumOf(hive, p)!)).toBe(false);
          expect(hive.sanctums.Jupiter).toBe(keyOf(jupiter));
          cells.add(keyOf(jupiter));
        }
      }
      expect(cells.size).toBeGreaterThan(1);
    });

    it('keeps ♃’s cell, an ordinary qliphah, once ♃ is unsealed', () => {
      for (const seed of SEEDS.slice(0, 20)) {
        const before = generateHive(seed, 1, ['Mercury', 'Venus']);
        const after = generateHive(seed, 1, ['Mercury', 'Venus', 'Jupiter']);
        expect(sanctumOf(after, 'Jupiter')).toBeUndefined();
        expect(after.sanctums.Jupiter).toBe(before.sanctums.Jupiter);
        expect((after.cells[after.sanctums.Jupiter!] as Sealed).sanctum).toBeNull();
      }
    });

    it('keeps ♂’s cell, an ordinary qliphah, once ♂ is unsealed', () => {
      for (const seed of SEEDS.slice(0, 20)) {
        const before = generateHive(seed, 1, ['Mercury', 'Venus']);
        const after = generateHive(seed, 1, ['Mercury', 'Venus', 'Mars']);
        expect(sanctumOf(after, 'Mars')).toBeUndefined();
        expect(after.sanctums.Mars).toBe(before.sanctums.Mars);
        expect((after.cells[after.sanctums.Mars!] as Sealed).sanctum).toBeNull();
      }
    });

    it('maps no ♄ sanctum until ♂ and ♃ are both unsealed', () => {
      for (const seed of SEEDS.slice(0, 50)) {
        for (const unsealed of [[], ['Mercury', 'Venus'], ['Mercury', 'Venus', 'Mars'], ['Mercury', 'Venus', 'Jupiter']] as Planet[][]) {
          const hive = generateHive(seed, 1, unsealed, SATURN_JELLY);
          expect(hive.sanctums.Saturn).toBeUndefined();
          for (const c of cellsWithin(5).filter((c) => ring(c) > 3)) expect(hive.cells[keyOf(c)]!.kind).toBe('unmapped');
        }
      }
    });

    it('maps no ♄ sanctum, with ♂ and ♃ unsealed, until the swarms have paid saturnJelly royal jelly in all', () => {
      const all: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];
      for (const seed of SEEDS.slice(0, 50)) {
        for (const paid of [undefined, D(0), SATURN_JELLY.sub(1)]) {
          const hive = generateHive(seed, 2, all, paid);
          expect(hive.sanctums.Saturn).toBeUndefined();
          for (const c of cellsWithin(5).filter((c) => ring(c) > 3)) expect(hive.cells[keyOf(c)]!.kind).toBe('unmapped');
        }
        expect(generateHive(seed, 2, all, SATURN_JELLY).sanctums.Saturn).toBeDefined();
        expect(generateHive(seed, 2, all, SATURN_JELLY.add(1)).sanctums.Saturn).toBeDefined();
      }
    });

    it('maps the ♄ sanctum, one ring-4 cell bordering ring 3, once ♂ and ♃ are unsealed and the jelly is paid; the rest of ring 4 stays unmapped', () => {
      const cells = new Set<string>();
      for (const seed of SEEDS) {
        const hive = generateHive(seed, 2, ['Mercury', 'Venus', 'Mars', 'Jupiter'], SATURN_JELLY);
        const site = hive.sanctums.Saturn!;
        expect(site).toBeDefined();
        const saturn = cellsWithin(5).find((c) => keyOf(c) === site)!;
        expect(ring(saturn)).toBe(4);
        expect(neighbours(saturn).some((n) => ring(n) === 3)).toBe(true);
        expect(hive.cells[site]).toMatchObject({ kind: 'sealed', sanctum: 'Saturn' });
        for (const p of ['Mars', 'Jupiter'] as const) expect(adjacent(saturn, cellsWithin(3).find((c) => keyOf(c) === hive.sanctums[p])!)).toBe(false);
        // The Supernals sanctum is laid in ring 5 too, drawn only once ♄ is unsealed (abyss.test.ts).
        for (const c of cellsWithin(5).filter((c) => ring(c) > 3 && keyOf(c) !== site && keyOf(c) !== hive.sanctums.Supernals)) expect(hive.cells[keyOf(c)]!.kind).toBe('unmapped');
        cells.add(site);
      }
      expect(cells.size).toBeGreaterThan(1);
    });

    it('keeps the ☿ ♀ ♂ ♃ sanctum cells where they were when the ♄ sanctum is mapped', () => {
      for (const seed of SEEDS.slice(0, 50)) {
        const before = generateHive(seed, 2, ['Mercury', 'Venus', 'Mars']);
        const after = generateHive(seed, 2, ['Mercury', 'Venus', 'Mars', 'Jupiter'], SATURN_JELLY);
        const { Saturn: _, Supernals: _s, ...rest } = after.sanctums;
        expect(rest).toEqual(before.sanctums);
      }
    });

    it('locks with Fire only once ♂ is unsealed, and then with all four elements', () => {
      const locks = (unsealed: Planet[]) => new Set(SEEDS.flatMap((s) => sealed(generateHive(s, 1, unsealed)).map(([, x]) => x.lock)));
      expect([...locks(['Mercury', 'Venus'])].sort()).toEqual(['Air', 'Earth', 'Water', null].sort());
      expect([...locks(['Mercury', 'Venus', 'Mars'])].sort()).toEqual(['Air', 'Earth', 'Fire', 'Water', null].sort());
    });

    it('locks round(n/4) of ring 3’s ordinary qliphoth', () => {
      for (const seed of SEEDS) {
        const ordinary = sealed(generateHive(seed, 1)).filter(([c, s]) => ring(c) === 3 && s.sanctum === null);
        expect(ordinary.filter(([, s]) => s.lock !== null)).toHaveLength(Math.round(ordinary.length / 4));
      }
    });

    it('reads ring 3, ♂ and ♃ from Albedo’s table, × swarmFactor per swarm', () => {
      const near = (x: Num, y: number) => x.sub(D(y)).abs().lt(1e-6);
      const { rings, sanctums } = TUNING.resistance.Albedo;
      for (const seed of SEEDS.slice(0, 20)) {
        const cells = sealed(generateHive(seed, 2));
        for (const [, s] of cells.filter(([c]) => ring(c) === 3)) {
          const expected = rings[2]! * (s.sanctum === null ? 1 : sanctums[s.sanctum]!);
          expect(near(s.resistance, expected * TUNING.conquest.swarmFactor ** 2)).toBe(true);
        }
      }
    });
  });

  it('lays a Nigredo hive out exactly as before ♂ existed', () => {
    // FIRST_SEED's first hive, as the sanctum test helper and the pace runner know it.
    const hive = generateHive(1, 0);
    expect(hive.sanctums).toEqual({ Mercury: '-1,2', Venus: '-2,0' });
    expect(hive.maxRadius).toBe(2);
  });
});

