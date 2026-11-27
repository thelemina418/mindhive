/** Radius 5 hives (spec 08, #51): a hive founded in Rubedo maps rings 1–5. */
import { describe, expect, it } from 'vitest';
import {
  abyssGated,
  apply,
  canTarget,
  cellsWithin,
  generateHive,
  hexOf,
  isMapped,
  keyOf,
  nextAutoTarget,
  planetaryStanding,
  ring,
  type CellState,
  type GameState,
  type Hive,
  type Variety,
} from './engine';
import { ABYSS_JELLY, ALL_UNSEALED, besideSupernals, citrinitasState } from './abyss.test-helper';
import { laid } from './spirit.test-helper';
import { conquer } from './conquest';
import { GOALS } from './goal';
import { TUNING } from './catalogue';
import { mul, pow } from './num';

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 1);
const rubedoHive = (seed: number, swarms = 7): Hive => generateHive(seed, swarms, ALL_UNSEALED, ABYSS_JELLY, true);
const ringCells = (n: number) => cellsWithin(n).filter((c) => ring(c) === n);

describe('a hive founded in Rubedo', () => {
  it('has radius 5, and maps every ring-5 cell', () => {
    for (const seed of SEEDS) {
      const hive = rubedoHive(seed);
      expect(hive.maxRadius).toBe(5);
      expect(Object.keys(hive.cells)).toHaveLength(91);
      for (const c of ringCells(5)) expect(isMapped(hive, c)).toBe(true);
      expect(Object.values(hive.cells).some((c) => c.kind === 'unmapped')).toBe(false);
    }
  });
});

/** A game in Rubedo, in a hive founded with the Abyss crossed, made by editing the public state. */
function rubedoState(): GameState {
  const s = citrinitasState();
  return { ...s, swarms: 7, abyssCrossed: true, hive: rubedoHive(s.seed) };
}

/** `state` with every cell of rings 1–4 open, as if conquered, and `layout` laid, by editing only the hive. */
function ringFourOpen(layout: Record<string, Variety> = {}, state: GameState = rubedoState()): GameState {
  const opened = Object.fromEntries(cellsWithin(4).filter((c) => ring(c) > 0).map((c) => [keyOf(c), { kind: 'open' } as const]));
  const s = { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, ...opened } } };
  return laid(layout, s);
}

type Sealed = Extract<CellState, { kind: 'sealed' }>;
const sealedOn = (hive: Hive, n: number): Sealed[] =>
  ringCells(n).map((c) => hive.cells[keyOf(c)]!).filter((c): c is Sealed => c.kind === 'sealed');

describe('ring 5’s draws', () => {
  it('come after every earlier draw: rings 1–4 are as a Citrinitas hive on the same seed lays them', () => {
    for (const seed of SEEDS) {
      const rubedo = rubedoHive(seed);
      const citrinitas = generateHive(seed, 7, ALL_UNSEALED, ABYSS_JELLY);
      const inner = (h: Hive) => Object.fromEntries(Object.entries(h.cells).filter(([k]) => ring(hexOf(k)) <= 4));
      expect(inner(rubedo)).toEqual(inner(citrinitas));
      expect(rubedo.sanctums).toEqual(citrinitas.sanctums);
      expect(rubedo.shells).toEqual(citrinitas.shells);
      expect(rubedo.signShells).toEqual(citrinitas.signShells);
    }
  });

  it('seal ring 5’s other 29 cells at ring 5’s resistance, × swarmFactor per swarm', () => {
    const swarms = 7;
    const expected = mul(TUNING.resistance.Rubedo.rings[4]!, pow(TUNING.conquest.swarmFactor, swarms));
    for (const seed of SEEDS) {
      const ring5 = sealedOn(rubedoHive(seed, swarms), 5);
      expect(ring5).toHaveLength(29);
      for (const c of ring5) expect(c.resistance.eq(expected)).toBe(true);
    }
  });

  it('set ring 5 provisionally above ring 4', () => {
    const { rings } = TUNING.resistance.Rubedo;
    expect(rings).toHaveLength(5);
    expect(rings[4]!).toBeGreaterThan(rings[3]!);
  });

  it('lock round(n/4) of ring 5’s ordinary qliphoth from the arc’s elements, and never to Spirit', () => {
    const used = new Set<string | null>();
    for (const seed of SEEDS) {
      const ring5 = sealedOn(rubedoHive(seed), 5);
      expect(ring5.filter((c) => c.lock !== null)).toHaveLength(Math.round(29 / 4));
      for (const c of ring5) used.add(c.lock);
    }
    expect([...used].sort()).toEqual(['Air', 'Earth', 'Fire', 'Water', null].sort());
  });

  it('lay no sanctum in ring 5 but the Supernals', () => {
    for (const seed of SEEDS) expect(sealedOn(rubedoHive(seed), 5).every((c) => c.sanctum === null)).toBe(true);
  });
});

describe('the Supernals cell in a Rubedo hive', () => {
  it('is open, within the radius, and takes a glyph', () => {
    const state = rubedoState();
    const site = hexOf(state.hive.sanctums.Supernals!);
    expect(state.hive.cells[keyOf(site)]).toEqual({ kind: 'open' });
    expect(ring(site)).toBeLessThanOrEqual(state.hive.maxRadius);
    const placed = apply(state, { type: 'place', variety: 'Sol', cell: site, at: 0 });
    expect(placed.hive.contents[keyOf(site)]).toMatchObject({ kind: 'glyph', variety: 'Sol' });
  });

  it('cannot take a glyph in the hive the Abyss fell in, whose radius is 4', () => {
    const { cell, state } = besideSupernals();
    const crossed = { ...state, abyssCrossed: true, hive: { ...state.hive, cells: { ...state.hive.cells, [keyOf(cell)]: { kind: 'open' as const } } } };
    expect(apply(crossed, { type: 'place', variety: 'Sol', cell, at: 0 }).hive.contents[keyOf(cell)]).toBeUndefined();
  });
});

describe('the Abyss gate in Rubedo', () => {
  it('is off once the Abyss is crossed, though the planetary shells stand', () => {
    const state = rubedoState();
    expect(planetaryStanding(state.hive)).toBe(6);
    expect(abyssGated(state.hive)).toBe(false);
  });

  it('is off in the hive the Abyss fell in, from the crossing', () => {
    const { cell, state } = besideSupernals();
    const crossed = conquer({ ...state, hive: { ...state.hive, target: cell } });
    expect(crossed.abyssCrossed).toBe(true);
    expect(abyssGated(crossed.hive)).toBe(false);
  });
});

describe('targeting in a Rubedo hive', () => {
  it('reaches a ring-5 qliphah once it borders the hive', () => {
    const state = ringFourOpen();
    const edge = ringCells(5).find((c) => state.hive.cells[keyOf(c)]!.kind === 'sealed')!;
    expect(canTarget(rubedoState(), edge)).toBe(false);
    expect(canTarget(state, edge)).toBe(true);
    expect(apply(state, { type: 'target', cell: edge, at: 0 }).hive.target).toEqual(edge);
  });

  it('auto-targets ring 5 once rings 1–4 have fallen', () => {
    const state = ringFourOpen({ '4,0': 'Sol', '3,0': 'Luna', '2,0': 'Luna', '1,0': 'Luna' });
    const next = nextAutoTarget(state);
    expect(next && ring(next)).toBe(5);
  });
});

describe('the Rubedo Goal', () => {
  const reach = () => GOALS.Rubedo.find((g) => g.id === 'reach-ring-5')!;

  it('names `Reach ring 5`', () => {
    expect(reach().text).toBe('Reach ring 5');
  });

  it('is past `Reach ring 5` once a ring-5 qliphah borders the hive grown from the Heart, not the open Supernals cell alone', () => {
    expect(reach().done(rubedoState())).toBe(false);
    expect(reach().done(ringFourOpen())).toBe(true);
  });

  it('never counts `Reach ring 5` in the hive the Abyss fell in', () => {
    const { state } = besideSupernals();
    expect(reach().done({ ...state, abyssCrossed: true })).toBe(false);
  });
});
