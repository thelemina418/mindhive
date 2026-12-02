import { describe, expect, it } from 'vitest';
import { D as num } from './num';
import { apply, availableVarieties, cellsWithin, grimoireEntries, HEART, reveal, hiveRates, initialState, keyOf, levelThreshold, planetLevel, type Action, type CellState, type GameState, type Hex, type Variety } from './engine';

const HOUR = 3600;

/** The seconds that put ☉ at the level `hours` give any other planet. */
const sunAtLevelOf = (hours: number): number => {
  const level = planetLevel(hours * HOUR, 'Venus');
  return level === 0 ? 0 : levelThreshold(level, 'Sun') * HOUR;
};

/**
 * A fresh state after `swarms` swarms, with ♀ at `hours` of credited time and
 * ☉ at the level those hours give ♀ (☉ has its own table, spec 14), ♀ unsealed, and every cell within radius 4 open but the Heart, so no
 * qliphah drains a glyph unless a test seals one.
 */
function clear(hours: number, swarms = 1): GameState {
  const s = initialState();
  const cells = Object.fromEntries(cellsWithin(4).map((c) => [keyOf(c), keyOf(c) === keyOf(HEART) ? { kind: 'heart' } : { kind: 'open' }])) as Record<string, CellState>;
  return { ...s, swarms, unsealed: ['Venus'], planetTime: { Sun: sunAtLevelOf(hours), Venus: hours * HOUR }, hive: { ...s.hive, maxRadius: 4, cells } };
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

  it('takes ☉’s ruler multiplier once per route, however many ☉ glyphs it passes (ADR 0004)', () => {
    // Leo 1: ☉ ×1.25 once per route, raw qi as Fire ×1.1. Helios shines into Sol: 1 × 2 × 2 × 1.25 × 1.1.
    const s = { ...run(albedo, place('Sol', A), place('Helios', C)), zodiac: { Leo: 1 } };
    const rates = hiveRates(s);
    expect(rates.routes.find((r) => keyOf(r.source) === keyOf(C))?.cells).toEqual([C, A, HEART]);
    expect(rates.bySource[keyOf(C)]?.toNumber()).toBeCloseTo(5.5);
  });

  it('joins the glyph at the end of its line to its chain for path reach', () => {
    // Helios and Aphrodite across two empty cells: ☉ and ♀ share a component, so Nun is active.
    const joined = hiveRates(run(albedo, place('Aphrodite', A), place('Helios', D)));
    expect(joined.paths.map((p) => [p.path, p.strength])).toEqual([['Nun', 1]]);
    const apart = hiveRates(run(albedo, place('Aphrodite', A), place('Sol', D)));
    expect(apart.paths).toEqual([]);
  });
});

describe('Ishtar (♀)', () => {
  const albedo = clear(3);
  // A source and Ishtar run to the Heart along the E line; the target T sits two beyond Ishtar.
  const I: Hex = { q: 1, r: 0 };
  const S: Hex = { q: 1, r: 1 };
  const T: Hex = { q: 3, r: 0 };
  const diverted = (s: GameState, into = T) => hiveRates(s).diversion[keyOf(into)]?.toNumber() ?? 0;

  it('gives ♀ Ishtar only in Albedo, at ♀ level 3 or above', () => {
    expect(availableVarieties(albedo, 'Venus')).toEqual(['Aphrodite', 'Ishtar']);
    expect(availableVarieties(clear(3, 0), 'Venus')).toEqual(['Aphrodite']);
    expect(availableVarieties(clear(1.5), 'Venus')).toEqual(['Aphrodite']);
  });

  it('diverts into a target two cells away', () => {
    const s = run(sealed(albedo, T, true), place('Sol', S), place('Ishtar', I));
    expect(hiveRates(s).routes[0]?.cells).toEqual([S, I, HEART]);
    // Sol makes 2 qi/s; Ishtar, out of the qliphah's drain, diverts a quarter of it.
    expect(diverted(s)).toBe(0.5);
  });

  it('is what reaches: Aphrodite in her place diverts nothing', () => {
    expect(diverted(run(sealed(albedo, T, true), place('Sol', S), place('Aphrodite', I)))).toBe(0);
  });

  it('reaches no further than two cells', () => {
    const far: Hex = { q: 4, r: 0 };
    expect(diverted(run(sealed(albedo, far, true), place('Sol', S), place('Ishtar', I)))).toBe(0);
  });

  it('diverts beside the target like any glyph, and is drained there', () => {
    // A target at (2,-1) borders Ishtar but not Sol: its drain takes 5% of what leaves her first.
    const beside: Hex = { q: 2, r: -1 };
    const s = run(sealed(albedo, beside, true), place('Sol', S), place('Ishtar', I));
    expect(diverted(s, beside)).toBeCloseTo(0.5 * 0.95);
  });
});

describe('the Grimoire', () => {
  const appeared = (s: GameState) => grimoireEntries(reveal(s)).map((e) => e.concept);

  it('reveals Helios and Ishtar when each is granted, not before', () => {
    expect(appeared(clear(3))).toEqual(expect.arrayContaining(['Helios', 'Ishtar']));
    expect(appeared(clear(3, 0))).not.toContain('Helios');
    expect(appeared(clear(1.5))).not.toContain('Ishtar');
  });
});
