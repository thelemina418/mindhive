import { describe, expect, it } from 'vitest';
import { apply, hiveRates, initialState, keyOf, type Action, type GameState, type Hex, type Variety } from './engine';
import { eq } from './num';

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
    // Ayin (☉–☿) makes Sol emit 1.5 qi/s; its Sulphur doubles that to 3, and Hermes keeps all of it.
    const rates = hiveRates(run(opened(), place('Sol', B), place('Hermes', A)));
    expect(eq(rates.honey, 3)).toBe(true);
    expect(rates.routes[0]?.tints).toEqual([null, 'Air', 'Air']);
  });

  it('is overridden by a later glyph’s tint: Luna between Hermes and the Heart makes it Water', () => {
    const rates = hiveRates(run(opened(C), place('Sol', C), place('Hermes', B), place('Luna', A)));
    expect(rates.routes[0]?.tints).toEqual([null, 'Air', 'Water', 'Water']);
  });

  it('carries path reach: Sol and Luna either side of a Hermes share a component for Samekh', () => {
    const rates = hiveRates(run(opened(C), place('Sol', A), place('Hermes', B), place('Luna', C)));
    expect(rates.paths.map((p) => [p.path, p.strength])).toEqual([
      ['Samekh', 1],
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
    expect(eq(rates.honey, 2)).toBe(true);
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
