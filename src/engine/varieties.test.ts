import { describe, expect, it } from 'vitest';
import { apply, CATALOGUE, hiveRates, initialState, keyOf, type Action, type GameState, type Hex, type Variety } from './engine';
import { eq, isNum } from './num';

const HEART: Hex = { q: 0, r: 0 };
const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const C: Hex = { q: 3, r: 0 };

/** The opening hive with `cells` opened as well and allowance for every starting variety, reached by editing only the hive. */
function opened(...cells: Hex[]): GameState {
  const s = initialState();
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    ...s,
    hive: {
      ...s.hive,
      maxRadius: 4,
      cells: { ...s.hive.cells, ...extra },
      allowance: { planets: { Sun: 3, Moon: 3, Mercury: 2, Venus: 2 }, sigils: {} },
    },
  };
}

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('Hermes (☿)', () => {
  it('passes qi on without loss, arriving tinted Air', () => {
    // Ayin (☉–☿) makes Sol emit 1.5 qi/s; its Sulphur doubles that to 3, drained 10% to 2.7.
    // Hermes keeps all of it but loses his own drain of 20%: 2.16.
    const rates = hiveRates(run(opened(), place('Sol', B), place('Hermes', A)));
    expect(rates.honey.toNumber()).toBeCloseTo(2.16);
    expect(rates.routes[0]?.tints).toEqual([null, 'Air', 'Air']);
  });

  it('is overridden by a later glyph’s tint: Luna between Hermes and the Heart makes it Water', () => {
    const rates = hiveRates(run(opened(C), place('Sol', C), place('Hermes', B), place('Luna', A)));
    expect(rates.routes[0]?.tints).toEqual([null, 'Air', 'Water', 'Water']);
  });

  it('carries no path between the glyphs either side of it: Sol and Luna either side of a Hermes each touch it, not each other', () => {
    const rates = hiveRates(run(opened(C), place('Sol', A), place('Hermes', B), place('Luna', C)));
    expect(rates.paths.map((p) => [p.path, p.strength])).toEqual([
      ['Ayin', 1],
      ['Resh', 1],
    ]);
  });
});

describe('Aphrodite (♀)', () => {
  it('tints passing qi Earth', () => {
    const rates = hiveRates(run(opened(), place('Sol', B), place('Aphrodite', A)));
    expect(rates.routes[0]?.tints).toEqual([null, 'Earth', 'Earth']);
  });

  it('pulls an adjacent source through her route even when it has a shorter one, Sulphur applying once', () => {
    // Sol on A could reach the Heart directly; Aphrodite on NE of the Heart, beside it, pulls it through her.
    const NE: Hex = { q: 1, r: -1 };
    const rates = hiveRates(run(opened(NE), place('Sol', A), place('Aphrodite', NE)));
    expect(rates.routes).toEqual([{ source: A, cells: [A, NE, HEART], tints: [null, 'Earth', 'Earth'] }]);
    // 2 qi/s, drained 15% at Sol (three sealed neighbours) and 20% at Aphrodite (four).
    expect(rates.honey.toNumber()).toBeCloseTo(1.36);
  });

  it('does not pull a source her only route runs back through', () => {
    const rates = hiveRates(run(opened(), place('Sol', A), place('Aphrodite', B)));
    expect(rates.routes).toEqual([{ source: A, cells: [A, HEART], tints: [null, null] }]);
    expect(rates.honey.toNumber()).toBeCloseTo(1.6);
  });

  it('pulls along her route that avoids the source when she has one', () => {
    // Aphrodite on B reaches the Heart by Conduits on NW of B and NE of the Heart, not back through Sol on A.
    const NWofB: Hex = { q: 2, r: -1 };
    const NE: Hex = { q: 1, r: -1 };
    const s = run(opened(NWofB, NE), place('Sol', A), place('Aphrodite', B));
    const rates = hiveRates(withConduits(s, NWofB, NE));
    expect(rates.routes).toEqual([
      { source: A, cells: [A, B, NWofB, NE, HEART], tints: [null, 'Earth', 'Earth', 'Earth', 'Earth'] },
    ]);
  });

  it('with several beside a source, the first in E, NE, NW, W, SW, SE order pulls it', () => {
    // Sol on A has Aphrodites to its NE (NE of the Heart) and its SW (SE of the Heart).
    const NE: Hex = { q: 1, r: -1 };
    const SE: Hex = { q: 0, r: 1 };
    const rates = hiveRates(run(opened(NE, SE), place('Sol', A), place('Aphrodite', SE), place('Aphrodite', NE)));
    expect(rates.routes[0]?.cells).toEqual([A, NE, HEART]);
  });
});

/**
 * `s` with a Conduit on each of `cells`, written straight into the hive with a
 * matching sigil allowance: sigils cannot be placed through `apply` yet.
 */
function withConduits(s: GameState, ...cells: Hex[]): GameState {
  const sigils = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'sigil', sigil: 'Conduit' } as const]));
  return {
    ...s,
    hive: {
      ...s.hive,
      contents: { ...s.hive.contents, ...sigils },
      allowance: { ...s.hive.allowance, sigils: { Conduit: cells.length } },
    },
  };
}

describe('Conduit', () => {
  it('carries a route from Sol to the Heart without a principle or a tint', () => {
    const rates = hiveRates(withConduits(run(initialState(), place('Sol', B)), A));
    expect(rates.routes).toEqual([{ source: B, cells: [B, A, HEART], tints: [null, null, null] }]);
  });

  it('is not drained by the qliphoth beside it', () => {
    // Sol on B: 2 qi/s drained 10% = 1.8; the Conduit on A, beside four qliphoth, passes all of it.
    const rates = hiveRates(withConduits(run(initialState(), place('Sol', B)), A));
    expect(eq(rates.honey, 1.8)).toBe(true);
    expect(rates.byCell['1,0']!.drain).toBe(0);
  });

  it('keeps the tint of the qi it carries', () => {
    const rates = hiveRates(withConduits(run(opened(C), place('Sol', C), place('Luna', B)), A));
    expect(rates.routes[0]?.tints).toEqual([null, 'Water', 'Water', 'Water']);
  });

  it('joins two glyphs into one component for paths', () => {
    const s = run(opened(C), place('Sol', A), place('Luna', C));
    expect(hiveRates(s).paths).toEqual([]);
    expect(hiveRates(withConduits(s, B)).paths.map((p) => [p.path, p.strength])).toEqual([['Samekh', 1]]);
  });
});

describe('emission (ADR-0003)', () => {
  it('is a Num for every source in the catalogue', () => {
    const sources = Object.values(CATALOGUE).filter((v) => v.emits !== undefined);
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.every((v) => isNum(v.emits))).toBe(true);
  });
});
