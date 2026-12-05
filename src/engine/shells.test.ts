import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { fallenShells, generateHive, HEART, reveal, hexOf, keyOf, neighbours, nextShell, ring, SATURN_AVERSE, shellAt, SHELLS, type CellState, type Hex, type Hive, type Planet } from './engine';
import { D } from './num';
import { TUNING } from './catalogue';
import { ABYSS_JELLY, citrinitasState } from './abyss.test-helper';
import { SATURN_JELLY } from './saturn.test-helper';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const OPENING: Hex[] = [HEART, { q: 1, r: 0 }, { q: 2, r: 0 }];
/** The six planets with an averse shell, in the order of the spheres outward. */
const SPHERES: Planet[] = ['Moon', 'Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter'];

type Sealed = Extract<CellState, { kind: 'sealed' }>;
const citrinitasHive = (seed: number, swarms = 3): Hive => generateHive(seed, swarms, ALL, ABYSS_JELLY);
const adjacent = (a: Hex, b: Hex) => neighbours(a).some((n) => keyOf(n) === keyOf(b));
const isCorner = (c: Hex) => ring(c) === 4 && neighbours(c).filter((n) => ring(n) === 3).length === 1;

/**
 * A digest of 40 hives' cells and sanctum sites, a ring-4 corner's resistance
 * and the Supernals cell's left out (the shells' and the Supernals'
 * multiples set them, and #37 derives both): pinned from the generator before
 * the shells, so no earlier draw may move.
 */
function digest(unsealed: Planet[], jelly: number, swarms: number, crossed = false): string {
  const h = createHash('sha256');
  for (const seed of SEEDS.slice(0, 40)) {
    const hive = generateHive(seed, swarms, unsealed, D(jelly), crossed);
    const multiplied = (k: string) => isCorner(hexOf(k)) || k === hive.sanctums.Supernals;
    const cells = Object.entries(hive.cells).map(([k, c]) => (c.kind === 'sealed' ? { ...c, resistance: multiplied(k) ? null : c.resistance.toString() } : c));
    h.update(JSON.stringify([cells, hive.sanctums, hive.maxRadius]));
  }
  return h.digest('hex').slice(0, 16);
}

describe('averse shells in the generator', () => {
  it('lays the six shells on ring 4’s six corners of every Citrinitas hive, one planet each', () => {
    for (const seed of SEEDS) {
      for (const swarms of [3, 7]) {
        const hive = citrinitasHive(seed, swarms);
        expect(Object.keys(hive.shells).sort()).toEqual([...SPHERES].sort());
        const cells = Object.values(hive.shells).map((k) => hexOf(k!));
        expect(new Set(cells.map(keyOf)).size).toBe(6);
        for (const c of cells) {
          expect(isCorner(c)).toBe(true);
          expect(hive.cells[keyOf(c)]!.kind).toBe('sealed');
        }
      }
    }
  });

  it('draws which planet takes which corner from the seed', () => {
    const layouts = new Set(SEEDS.map((s) => JSON.stringify(citrinitasHive(s).shells)));
    expect(layouts.size).toBeGreaterThan(50);
    expect(citrinitasHive(SEEDS[3]!).shells).toEqual(citrinitasHive(SEEDS[3]!).shells);
  });

  it('never lays a shell on or beside an opening cell, nor on a sanctum’s cell', () => {
    for (const seed of SEEDS) {
      const hive = citrinitasHive(seed);
      const sites = Object.values(hive.sanctums);
      for (const k of Object.values(hive.shells)) {
        const c = hexOf(k!);
        for (const o of OPENING) expect(keyOf(c) === keyOf(o) || adjacent(c, o)).toBe(false);
        expect(sites).not.toContain(k);
      }
    }
  });

  it('lays no shells in Nigredo, in Albedo, or in the hive ♄ fell in', () => {
    expect(generateHive(SEEDS[0]!, 0).shells).toEqual({});
    expect(generateHive(SEEDS[0]!, 2, ['Mercury', 'Venus']).shells).toEqual({});
    expect(generateHive(SEEDS[0]!, 2, ALL.slice(0, 4), SATURN_JELLY).shells).toEqual({});
  });

  it('moves no earlier draw: every hive’s cells and sanctums are as they were, a ring-4 corner’s resistance aside', () => {
    expect({
      nigredo: digest([], 0, 0),
      albedo: digest(['Mercury', 'Venus'], 0, 2),
      albedoSaturn: digest(['Mercury', 'Venus', 'Mars', 'Jupiter'], 700, 2),
      citrinitas: digest(ALL, 0, 3),
      citrinitasAbyss: digest(ALL, 2000, 5),
      // A hive founded in Rubedo (#51): radius 5, ring 5's draws after every other.
      rubedo: digest(ALL, 2000, 6, true),
    }).toEqual({
      // Nigredo's and Albedo's digests re-recorded by #133, then #135, #136, #186 and its pace fixes, for their re-derived resistances;
      // only resistance changed in the tables, so those hives' draws are otherwise unchanged.
      nigredo: 'd4fa688521840938',
      albedo: 'dd61e306077b1b03',
      albedoSaturn: '2a572f4da278d8c9',
      citrinitas: 'dd26b6313fb3fcc5',
      citrinitasAbyss: '7548de93d480d971',
      rubedo: 'b8b12ff74c2e2050',
    });
  });
});

describe('averse shells’ resistance', () => {
  const ring4 = TUNING.resistance.Citrinitas.rings[3]!;

  it('is ring 4’s × the shell’s multiple × swarmFactor per swarm', () => {
    const swarms = 4;
    const hive = citrinitasHive(SEEDS[0]!, swarms);
    const thagirion = hive.cells[hive.shells.Sun!] as Sealed;
    expect(thagirion.resistance.sub(D(ring4 * TUNING.resistance.Citrinitas.shells!.Sun * TUNING.conquest.swarmFactor ** swarms)).abs().lt(1e-6)).toBe(true);
  });

  it('rises in the order of the spheres, from ring 4’s ordinary qliphah: no corner is easier than it was before the shells (#37)', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const hive = citrinitasHive(seed, 4);
      const resistances = SPHERES.map((p) => (hive.cells[hive.shells[p as keyof Hive['shells']]!] as Sealed).resistance);
      resistances.forEach((r, i) => expect(i === 0 ? r.gte(D(ring4 * TUNING.conquest.swarmFactor ** 4).sub(1e-6)) : r.gt(resistances[i - 1]!)).toBe(true));
    }
  });

  it('keeps the multiples in TUNING', () => {
    expect(Object.keys(TUNING.resistance.Citrinitas.shells!).sort()).toEqual([...SPHERES].sort());
  });

  it('keeps each corner’s lock as drawn, so some shells are locked and some not', () => {
    const locks = new Set<string | null>();
    for (const seed of SEEDS) {
      const hive = citrinitasHive(seed);
      for (const k of Object.values(hive.shells)) locks.add((hive.cells[k!] as Sealed).lock);
    }
    expect(locks.has(null)).toBe(true);
    expect(locks.size).toBeGreaterThan(1);
  });
});

/** `hive` with the shells of `planets` conquered, by editing only its cells. */
const conquered = (hive: Hive, planets: Planet[]): Hive => ({
  ...hive,
  cells: { ...hive.cells, ...Object.fromEntries(planets.map((p) => [hive.shells[p as keyof Hive['shells']]!, { kind: 'open' } as const])) },
});

describe('the Grimoire’s Averse shells entry', () => {
  it('appears when the first shell falls, and not before', () => {
    const s = citrinitasState();
    expect(reveal(s).grimoire.appeared).not.toContain('Averse shells');
    const fallen = { ...s, hive: conquered(s.hive, ['Venus']) };
    expect(reveal(fallen).grimoire.appeared).toContain('Averse shells');
  });
});

describe('which shells have fallen', () => {
  const hive = citrinitasHive(SEEDS[0]!);

  it('names none fallen in a new hive, and the next as ☽’s Gamaliel', () => {
    expect(fallenShells(hive)).toEqual([]);
    expect(nextShell(hive)).toBe('Moon');
  });

  it('names those conquered, in the order of the spheres, whatever order they fell in', () => {
    const after = conquered(hive, ['Sun', 'Moon', 'Mercury']);
    expect(fallenShells(after)).toEqual(['Moon', 'Mercury', 'Sun']);
    expect(nextShell(after)).toBe('Venus');
  });

  it('names no next shell once all six have fallen', () => {
    const after = conquered(hive, SPHERES);
    expect(fallenShells(after)).toEqual(SPHERES);
    expect(nextShell(after)).toBeNull();
  });

  it('names none, fallen or next, in a hive with no shells', () => {
    const albedo = generateHive(SEEDS[0]!, 2, ['Mercury', 'Venus']);
    expect(fallenShells(albedo)).toEqual([]);
    expect(nextShell(albedo)).toBeNull();
  });

  it('names each shell and the planet it is the averse of, and ♄’s averse', () => {
    expect(SHELLS.map((s) => s.name)).toEqual(['Gamaliel', 'Samael', "A'arab Zaraq", 'Thagirion', 'Golachab', 'Gamchicoth']);
    expect(shellAt(hive, hive.shells.Sun!)).toBe('Sun');
    expect(shellAt(hive, hive.sanctums.Saturn!)).toBeNull();
    expect(SATURN_AVERSE).toBe('Satariel');
  });
});
