import { describe, expect, it } from 'vitest';
import { cellsWithin, generateHive, HEART, hexOf, jellyGain, keyOf, neighbours, ring, type CellState, type Hex, type Hive, type Planet } from './engine';
import { D, eq } from './num';
import { TUNING } from './catalogue';
import { SATURN_JELLY } from './saturn.test-helper';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const OPENING = [HEART, { q: 1, r: 0 }, { q: 2, r: 0 }];

type Sealed = Extract<CellState, { kind: 'sealed' }>;
const citrinitasHive = (seed: number, swarms = 3): Hive => generateHive(seed, swarms, ALL, SATURN_JELLY);
const sealedIn = (hive: Hive): [Hex, Sealed][] =>
  cellsWithin(hive.maxRadius).flatMap((c) => {
    const s = hive.cells[keyOf(c)]!;
    return s.kind === 'sealed' ? [[c, s] as [Hex, Sealed]] : [];
  });
const adjacent = (a: Hex, b: Hex) => neighbours(a).some((n) => keyOf(n) === keyOf(b));
const inward = (c: Hex) => neighbours(c).filter((n) => ring(n) === ring(c) - 1).length;

/** Each sanctum's ring and how many cells of the ring inside it its cell borders. */
const SHAPE: Partial<Record<Planet, [ring: number, inward: number]>> = {
  Mercury: [2, 2],
  Venus: [2, 1],
  Mars: [3, 2],
  Jupiter: [3, 1],
  Saturn: [4, 2],
};

describe('generateHive in Citrinitas', () => {
  it('maps rings 1 to 4, seals all but the opening cells, and leaves ring 5 unmapped but for the Supernals sanctum', () => {
    for (const seed of SEEDS) {
      const hive = citrinitasHive(seed);
      expect(hive.maxRadius).toBe(4);
      for (const c of cellsWithin(5)) {
        if (OPENING.some((o) => keyOf(o) === keyOf(c)) || keyOf(c) === hive.sanctums.Supernals) continue;
        expect(hive.cells[keyOf(c)]!.kind).toBe(ring(c) <= 4 ? 'sealed' : 'unmapped');
      }
    }
  });

  it('keeps every sanctum’s cell in its ring and shape, never on or beside an opening cell or another sanctum', () => {
    for (const seed of SEEDS) {
      const hive = citrinitasHive(seed);
      const sites = ALL.map((p) => hexOf(hive.sanctums[p]!));
      ALL.forEach((p, i) => {
        const site = sites[i]!;
        expect([ring(site), inward(site)]).toEqual(SHAPE[p]);
        for (const o of OPENING) expect(keyOf(site) === keyOf(o) || adjacent(site, o)).toBe(false);
        for (const other of sites.filter((_, j) => j !== i)) expect(adjacent(site, other)).toBe(false);
      });
    }
  });

  it('places the ♄ cell where the seed says', () => {
    expect(new Set(SEEDS.map((s) => citrinitasHive(s).sanctums.Saturn)).size).toBeGreaterThan(10);
  });

  it('makes ♄’s cell an ordinary qliphah at ring 4’s resistance, × swarmFactor per swarm', () => {
    const ring4 = TUNING.resistance.Citrinitas.rings[3]!;
    for (const seed of SEEDS.slice(0, 20)) {
      const swarms = 3;
      const cell = citrinitasHive(seed, swarms).cells[citrinitasHive(seed, swarms).sanctums.Saturn!] as Sealed;
      expect(cell).toMatchObject({ kind: 'sealed', sanctum: null });
      expect(cell.resistance.sub(D(ring4 * TUNING.conquest.swarmFactor ** swarms)).abs().lt(1e-6)).toBe(true);
    }
  });

  it('sets ring 4 above ring 3', () => {
    const [, , three, four] = TUNING.resistance.Citrinitas.rings;
    expect(four!).toBeGreaterThan(three!);
  });

  it('counts ♄’s cell, once conquered, as a sanctum toward royal jelly', () => {
    const hive = citrinitasHive(SEEDS[0]!);
    const ordinary = keyOf(sealedIn(hive).find(([c]) => ring(c) === 4 && keyOf(c) !== hive.sanctums.Saturn)![0]);
    const gain = (k: string) => jellyGain({ hive: { ...hive, conquered: [k] }, hiveHoney: D(0) });
    expect(eq(gain(ordinary), 1)).toBe(true);
    expect(eq(gain(hive.sanctums.Saturn!), 6)).toBe(true);
  });

  it('locks round(n/4) of each ring’s ordinary qliphoth from ring 2 outward, using all four elements, and never ring 1', () => {
    const used = new Set<string | null>();
    for (const seed of SEEDS) {
      const cells = sealedIn(citrinitasHive(seed));
      expect(cells.filter(([c, s]) => ring(c) === 1 && s.lock !== null)).toEqual([]);
      for (const r of [2, 3, 4]) {
        const ordinary = cells.filter(([c]) => ring(c) === r);
        expect(ordinary.filter(([, s]) => s.lock !== null)).toHaveLength(Math.round(ordinary.length / 4));
      }
      for (const [, s] of cells) used.add(s.lock);
    }
    expect([...used].sort()).toEqual(['Air', 'Earth', 'Fire', 'Water', null].sort());
  });
});
