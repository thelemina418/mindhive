import { describe, expect, it } from 'vitest';
import { D as num } from './num';
import { apply, availableVarieties, cellsWithin, HEART, hiveRates, initialState, keyOf, type Action, type CellState, type GameState, type Hex, type Variety } from './engine';

const HOUR = 3600;

/**
 * A fresh state after `swarms` swarms, with ☉ and ♀ at `hours` of credited
 * time, ♀ unsealed, and every cell within radius 4 open but the Heart, so no
 * qliphah drains a glyph unless a test seals one.
 */
function clear(hours: number, swarms = 1): GameState {
  const s = initialState();
  const cells = Object.fromEntries(cellsWithin(4).map((c) => [keyOf(c), keyOf(c) === keyOf(HEART) ? { kind: 'heart' } : { kind: 'open' }])) as Record<string, CellState>;
  return { ...s, swarms, unsealed: ['Venus'], planetTime: { Sun: hours * HOUR, Venus: hours * HOUR }, hive: { ...s.hive, maxRadius: 4, cells } };
}

/** `s` with `cell` sealed as an ordinary qliphah, and made the target when `target` is set. */
function sealed(s: GameState, cell: Hex, target = false): GameState {
  const qliphah: CellState = { kind: 'sealed', sanctum: null, resistance: num(1000), lock: null };
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(cell)]: qliphah }, target: target ? cell : s.hive.target } };
}

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('the ☉ and ♀ second varieties', () => {
  it('give ☉ Helios only in Albedo, at ☉ level 3 or above', () => {
    expect(availableVarieties(clear(3), 'Sun')).toEqual(['Sol', 'Helios']);
    expect(availableVarieties(clear(3, 0), 'Sun')).toEqual(['Sol']);
    expect(availableVarieties(clear(1.5), 'Sun')).toEqual(['Sol']);
  });
});

describe('Helios (☉)', () => {
  const albedo = clear(3);
  const at = (q: number): Hex => ({ q, r: 0 });
  const [A, B, C, D] = [at(1), at(2), at(3), at(4)];

  it('shines straight to the Heart across empty cells', () => {
    const rates = hiveRates(run(albedo, place('Helios', C)));
    expect(rates.routes).toEqual([{ source: C, cells: [C, HEART], tints: [null, null] }]);
    // Emits 1 qi/s and multiplies it ×2 like Sol; nothing on the way.
    expect(rates.honey.toNumber()).toBe(2);
  });

  it('is what makes the line: Sol in its place is stranded', () => {
    expect(hiveRates(run(albedo, place('Sol', C))).routes[0]?.cells).toBeNull();
  });

  it('stops at the first glyph on its line and joins that glyph’s route', () => {
    const s = run({ ...albedo, unsealed: ['Venus', 'Mercury'] }, place('Hermes', A), place('Helios', D));
    expect(hiveRates(s).routes).toEqual([{ source: D, cells: [D, A, HEART], tints: [null, 'Air', 'Air'] }]);
  });

  it('shines only in a straight line', () => {
    // (3,-1) is three from the Heart but on no line through it.
    expect(hiveRates(run(albedo, place('Helios', { q: 3, r: -1 }))).routes[0]?.cells).toBeNull();
  });

  it('cannot shine past a qliphah', () => {
    expect(hiveRates(run(sealed(albedo, B), place('Helios', C))).routes[0]?.cells).toBeNull();
  });

  it('joins the glyph at the end of its line to its chain for path reach', () => {
    // Helios and Aphrodite across two empty cells: ☉ and ♀ share a component, so Nun is active.
    const joined = hiveRates(run(albedo, place('Aphrodite', A), place('Helios', D)));
    expect(joined.paths.map((p) => [p.path, p.strength])).toEqual([['Nun', 1]]);
    const apart = hiveRates(run(albedo, place('Aphrodite', A), place('Sol', D)));
    expect(apart.paths).toEqual([]);
  });
});
