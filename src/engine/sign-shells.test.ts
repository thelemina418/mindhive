/** The zodiacal shells (spec 07, #45): the generator's twelve, and the queries over them. */
import { describe, expect, it } from 'vitest';
import { fallenSignShells, generateHive, hexOf, keyOf, neighbours, reveal, ring, SIGN_SHELLS, signShellAt, signShellName, SIGNS, type CellState, type Hex, type Hive, type Planet } from './engine';
import { zodiacalCells } from './generate';
import { D } from './num';
import { TUNING } from './catalogue';
import { ABYSS_JELLY, citrinitasState } from './abyss.test-helper';
import { SATURN_JELLY } from './saturn.test-helper';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
type Sealed = Extract<CellState, { kind: 'sealed' }>;
const citrinitasHive = (seed: number, swarms = 3): Hive => generateHive(seed, swarms, ALL, ABYSS_JELLY);
const isRing3Corner = (c: Hex) => ring(c) === 3 && neighbours(c).filter((n) => ring(n) === 2).length === 1;
const isRing4Mid = (c: Hex) => ring(c) === 4 && Math.min(Math.abs(c.q), Math.abs(c.r), Math.abs(c.q + c.r)) === 2;

describe('the zodiacal shells’ names', () => {
  it('names one shell for each sign, in zodiac order', () => {
    expect(SIGN_SHELLS.map((s) => s.sign)).toEqual(SIGNS.map((s) => s.name));
    expect(new Set(SIGN_SHELLS.map((s) => s.name)).size).toBe(12);
    expect(signShellName('Leo')).toBe('Shalehbiron');
  });
});

describe('zodiacal shells in the generator', () => {
  it('starts from ring 3’s six corners and the middle cell of each of ring 4’s six sides', () => {
    const base = zodiacalCells();
    expect(base.filter(isRing3Corner)).toHaveLength(6);
    expect(base.filter(isRing4Mid)).toHaveLength(6);
    expect(base).toHaveLength(12);
  });

  it('lays all twelve in every Citrinitas hive, one sign each, on sealed cells of rings 3 and 4, six on each', () => {
    for (const seed of SEEDS) {
      for (const swarms of [3, 7]) {
        const hive = citrinitasHive(seed, swarms);
        expect(Object.keys(hive.signShells).sort()).toEqual(SIGNS.map((s) => s.name).sort());
        const cells = Object.values(hive.signShells).map((k) => hexOf(k!));
        expect(new Set(cells.map(keyOf)).size).toBe(12);
        expect(cells.filter((c) => ring(c) === 3)).toHaveLength(6);
        expect(cells.filter((c) => ring(c) === 4)).toHaveLength(6);
        for (const c of cells) expect(hive.cells[keyOf(c)]!.kind).toBe('sealed');
      }
    }
  });

  it('never lays one on a sanctum’s cell or a planetary shell’s, and moves one whose cell is a sanctum’s to a cell beside it on its ring', () => {
    const base = zodiacalCells().map(keyOf);
    let moved = 0;
    for (const seed of SEEDS) {
      const hive = citrinitasHive(seed);
      const sites = Object.values(hive.sanctums);
      const laid = Object.values(hive.signShells).map((k) => k!);
      for (const k of laid) {
        expect(sites).not.toContain(k);
        expect(Object.values(hive.shells)).not.toContain(k);
      }
      // ♃'s sanctum is always a ring-3 corner, so its corner's shell has moved.
      expect(base).toContain(hive.sanctums.Jupiter);
      for (const k of base) {
        if (!sites.includes(k)) {
          expect(laid).toContain(k);
          continue;
        }
        moved++;
        const beside = neighbours(hexOf(k)).filter((n) => ring(n) === ring(hexOf(k))).map(keyOf);
        expect(laid.filter((l) => !base.includes(l)).some((l) => beside.includes(l) || ring(hexOf(l)) === ring(hexOf(k)))).toBe(true);
      }
    }
    expect(moved).toBeGreaterThanOrEqual(SEEDS.length);
  });

  it('draws which sign takes which cell from the seed', () => {
    const layouts = new Set(SEEDS.map((s) => JSON.stringify(citrinitasHive(s).signShells)));
    expect(layouts.size).toBeGreaterThan(150);
    expect(citrinitasHive(SEEDS[3]!).signShells).toEqual(citrinitasHive(SEEDS[3]!).signShells);
  });

  it('leaves each cell its ring’s ordinary resistance', () => {
    const swarms = 4;
    const hive = citrinitasHive(SEEDS[0]!, swarms);
    for (const k of Object.values(hive.signShells)) {
      const ordinary = D(TUNING.resistance.Citrinitas.rings[ring(hexOf(k!)) - 1]! * TUNING.conquest.swarmFactor ** swarms);
      expect((hive.cells[k!] as Sealed).resistance.sub(ordinary).abs().lt(ordinary.mul(1e-9))).toBe(true);
    }
  });

  it('lays none in Nigredo, in Albedo, or in the hive ♄ fell in', () => {
    expect(generateHive(SEEDS[0]!, 0).signShells).toEqual({});
    expect(generateHive(SEEDS[0]!, 2, ['Mercury', 'Venus']).signShells).toEqual({});
    expect(generateHive(SEEDS[0]!, 2, ALL.slice(0, 4), SATURN_JELLY).signShells).toEqual({});
  });
});

describe('zodiacal shells in a hive', () => {
  it('knows the sign a cell’s shell is the averse of, and which have fallen, in zodiac order', () => {
    const s = citrinitasState();
    const leo = s.hive.signShells.Leo!;
    const aries = s.hive.signShells.Aries!;
    expect(signShellAt(s.hive, leo)).toBe('Leo');
    expect(signShellAt(s.hive, '0,0')).toBeNull();
    expect(fallenSignShells(s.hive)).toEqual([]);
    const cells = { ...s.hive.cells, [leo]: { kind: 'open' } as const, [aries]: { kind: 'open' } as const };
    expect(fallenSignShells({ ...s.hive, cells })).toEqual(['Aries', 'Leo']);
  });

  it('discloses Averse shells in the Grimoire when a zodiacal shell is the first to fall', () => {
    const s = citrinitasState();
    expect(reveal(s).grimoire.appeared).not.toContain('Averse shells');
    const k = s.hive.signShells.Virgo!;
    const fallen = reveal({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [k]: { kind: 'open' } }, conquered: [k] } });
    expect(fallen.grimoire.appeared).toContain('Averse shells');
  });
});
