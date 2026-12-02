/** The tithe (spec 12, #99): the share of its qi a glyph bordering the target diverts. */
import { describe, expect, it } from 'vitest';
import { levelThreshold, apply, cellsWithin, HEART, hiveRates, initialState, keyOf, NONE_AWAY, reveal, type Action, type CellState, type GameState, type Hex, type Tithe } from './engine';
import { D, type Num } from './num';
import { startFocus } from './focus.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** A ring-1 qliphah beside A that does not border B. */
const BESIDE_A: Hex = { q: 1, r: -1 };

const eq = (a: Num | undefined, b: number): boolean => a !== undefined && Math.abs(a.toNumber() - b) < 1e-9;
const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

/** Sol on B and Luna on A, targeting the qliphah beside A: Luna passes 1.008 qi/s after her drain. */
const puzzle = () => run(initialState(), place('Sol', B), place('Luna', A), { type: 'target', cell: BESIDE_A, at: 0 });

describe('diversion at each tithe', () => {
  it('is Light on a fresh game', () => {
    expect(initialState().tithe).toBe('Light');
  });

  it.each([
    ['Light', 0.252, 0.756],
    ['Even', 0.504, 0.504],
    ['Heavy', 0.756, 0.252],
  ] as const)('diverts at %s: %f qi/s into the target, %f honey/s left', (tithe, diverted, honey) => {
    const rates = hiveRates(apply(puzzle(), { type: 'setTithe', tithe, at: 0 }));
    expect(eq(rates.diversion[keyOf(BESIDE_A)], diverted)).toBe(true);
    expect(eq(rates.honey, honey)).toBe(true);
  });
});

const setTithe = (tithe: Tithe): Action => ({ type: 'setTithe', tithe, at: 0 });

describe('setting the tithe', () => {
  it('is set in tending, and setting the same tithe again leaves the very same state', () => {
    const even = apply(initialState(), setTithe('Even'));
    expect(even.tithe).toBe('Even');
    expect(apply(even, setTithe('Even'))).toBe(even);
  });

  it('is refused mid-session', () => {
    const focusing = startFocus(puzzle(), 0);
    expect(apply(focusing, setTithe('Heavy'))).toBe(focusing);
  });

  it('is refused while an honesty report is owed', () => {
    const owed = reveal({ ...puzzle(), honesty: { ...NONE_AWAY, awaySeconds: 60 } });
    expect(apply(owed, setTithe('Heavy'))).toBe(owed);
  });

  it('is kept across a swarm, though the swarm clears the target', () => {
    const ready = apply(reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'] }), setTithe('Heavy'));
    const swarmed = apply(ready, { type: 'swarm', at: 0 });
    expect(swarmed.swarms).toBe(1);
    expect(swarmed.tithe).toBe('Heavy');
  });
});

describe('the tithe on every glyph that diverts', () => {
  /** ☉ and ♀ at level 3 after a swarm, ♀ unsealed, every cell within radius 4 open: Ishtar is granted, and no qliphah drains. */
  function albedo(): GameState {
    const s = initialState();
    const cells = Object.fromEntries(cellsWithin(4).map((c) => [keyOf(c), keyOf(c) === keyOf(HEART) ? { kind: 'heart' } : { kind: 'open' }])) as Record<string, CellState>;
    return { ...s, swarms: 1, unsealed: ['Venus'], planetTime: { Sun: levelThreshold(3, 'Sun') * 3600, Venus: 3 * 3600 }, hive: { ...s.hive, maxRadius: 4, cells } };
  }
  const I: Hex = { q: 1, r: 0 };
  const S: Hex = { q: 1, r: 1 };
  /** Two cells beyond Ishtar, out of every other glyph's reach. */
  const T: Hex = { q: 3, r: 0 };

  it.each([
    ['Light', 0.5],
    ['Even', 1],
    ['Heavy', 1.5],
  ] as const)('sends Ishtar’s reach at %s: %f of Sol’s 2 qi/s', (tithe, diverted) => {
    const s0 = albedo();
    const qliphah: CellState = { kind: 'sealed', sanctum: null, resistance: D(1000), lock: null };
    const sealed: GameState = { ...s0, tithe, hive: { ...s0.hive, cells: { ...s0.hive.cells, [keyOf(T)]: qliphah }, target: T } };
    const s = run(sealed, { type: 'place', variety: 'Sol', cell: S, at: 0 }, { type: 'place', variety: 'Ishtar', cell: I, at: 0 });
    expect(eq(hiveRates(s).diversion[keyOf(T)], diverted)).toBe(true);
  });
});

describe('the Grimoire', () => {
  it('reveals the Tithe with the first target set, not before', () => {
    expect(initialState().grimoire.appeared).not.toContain('Tithe');
    expect(puzzle().grimoire.appeared).toContain('Tithe');
  });
});
