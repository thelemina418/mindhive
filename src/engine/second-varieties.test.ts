import { describe, expect, it } from 'vitest';
import { D as num } from './num';
import { apply, availableVarieties, grimoireEntries, HEART, hiveRates, initialState, keyOf, reveal, placedCount, planetAllowance, remaining, type Action, type GameState, type Hex, type Variety } from './engine';

const HOUR = 3600;

/** ☿ unsealed with `hours` of credited ☿ time, after `swarms` swarms, edited onto a fresh state. */
function mercury(hours: number, swarms: number): GameState {
  const s = initialState();
  return { ...s, swarms, unsealed: ['Mercury'], planetTime: { Mercury: hours * HOUR } };
}

/** `s` with `cells` opened as well, reached by editing only the cell map. */
function opened(s: GameState, ...cells: Hex[]): GameState {
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return { ...s, hive: { ...s.hive, maxRadius: 4, cells: { ...s.hive.cells, ...extra } } };
}

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('second varieties', () => {
  it('are available only in Albedo, at planet level 3 or above', () => {
    expect(availableVarieties(mercury(3, 0), 'Mercury')).toEqual(['Hermes']);
    expect(availableVarieties(mercury(1.5, 1), 'Mercury')).toEqual(['Hermes']);
    expect(availableVarieties(mercury(3, 1), 'Mercury')).toEqual(['Hermes', 'Thoth']);
  });

  it('leave the planet allowance unchanged: the level grants its +1 as well', () => {
    // Unsealing grants 1, and level 3 grants 3 more, in either arc.
    expect(planetAllowance(mercury(3, 0), 'Mercury')).toBe(4);
    expect(planetAllowance(mercury(3, 1), 'Mercury')).toBe(4);
  });

  it('offer nothing for a planet with no allowance', () => {
    expect(availableVarieties(initialState(), 'Mercury')).toEqual([]);
  });

  it('draw from the planet allowance they share with the first variety', () => {
    // ☿ allowance 1 + level 3 = 4: two Hermes and two Thoth fill it, and a fifth of either is refused.
    const cells: Hex[] = [{ q: 1, r: 0 }, { q: 2, r: 0 }, { q: 1, r: -1 }, { q: 0, r: 1 }, { q: -1, r: 0 }];
    const s = run(opened(mercury(3, 1), ...cells), place('Hermes', cells[0]!), place('Thoth', cells[1]!), place('Thoth', cells[2]!), place('Hermes', cells[3]!));
    expect(placedCount(s.hive, 'Mercury')).toBe(4);
    expect(remaining(s, 'Mercury')).toBe(0);
    expect(run(s, place('Thoth', cells[4]!))).toBe(s);
    expect(run(s, place('Hermes', cells[4]!))).toBe(s);
  });

  it('cannot be placed before they are available', () => {
    const s = opened(mercury(3, 0));
    expect(run(s, place('Thoth', { q: 1, r: 0 })).hive).toBe(s.hive);
  });
});

describe('Thoth (☿)', () => {
  const A: Hex = { q: 1, r: 0 };
  const B: Hex = { q: 2, r: 0 };
  const C: Hex = { q: 3, r: 0 };
  const D: Hex = { q: 4, r: 0 };
  const albedo = mercury(3, 1);

  it('routes qi across one empty cell in a straight line, the gap counting as no distance', () => {
    const rates = hiveRates(run(opened(albedo, B, C), place('Sol', C), place('Thoth', A)));
    expect(rates.routes).toEqual([{ source: C, cells: [C, A, HEART], tints: [null, 'Air', 'Air'] }]);
    expect(rates.honey.toNumber()).toBeGreaterThan(0);
  });

  it('jumps into the Heart across an empty ring-1 cell', () => {
    const rates = hiveRates(run(opened(albedo, B, C), place('Sol', C), place('Thoth', B)));
    expect(rates.routes[0]?.cells).toEqual([C, B, HEART]);
  });

  it('is what makes the jump: Hermes in its place leaves the source stranded', () => {
    const rates = hiveRates(run(opened(albedo, B, C), place('Sol', C), place('Hermes', A)));
    expect(rates.routes).toEqual([{ source: C, cells: null, tints: null }]);
  });

  it('jumps exactly one cell: not two empty cells', () => {
    const rates = hiveRates(run(opened(albedo, B, C, D), place('Sol', D), place('Thoth', A)));
    expect(rates.routes[0]?.cells).toBeNull();
  });

  it('jumps only an empty open cell, never a qliphah', () => {
    const s = run(opened(albedo, B, C), place('Sol', C), place('Thoth', A));
    const qliphah = { kind: 'sealed', sanctum: null, resistance: num(1000), lock: null } as const;
    const rates = hiveRates({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(B)]: qliphah } } });
    expect(rates.routes[0]?.cells).toBeNull();
  });

  it('jumps only in a straight line', () => {
    // (2,1) is two steps from A, but not along one direction.
    const bent: Hex = { q: 2, r: 1 };
    const rates = hiveRates(run(opened(albedo, B, { q: 1, r: 1 }, bent), place('Sol', bent), place('Thoth', A)));
    expect(rates.routes[0]?.cells).toBeNull();
  });

  it('joins the glyph beyond the gap to its chain for path reach, from either end', () => {
    // Sol beside the Heart, Thoth beyond an empty cell: ☉ and ☿ share a component, so Ayin is active.
    const rates = hiveRates(run(opened(albedo, B, C), place('Sol', A), place('Thoth', C)));
    expect(rates.paths.map((p) => [p.path, p.strength])).toEqual([['Ayin', 1]]);
    const apart = hiveRates(run(opened(albedo, B, C), place('Sol', A), place('Hermes', C)));
    expect(apart.paths).toEqual([]);
  });
});

describe('the Grimoire', () => {
  const appeared = (s: GameState) => grimoireEntries(reveal(s)).map((e) => e.concept);

  it('reveals a second variety’s entry when it is granted, not before', () => {
    expect(appeared(mercury(3, 1))).toContain('Thoth');
    expect(appeared(mercury(3, 0))).not.toContain('Thoth');
    expect(appeared(mercury(1.5, 1))).not.toContain('Thoth');
  });
});
