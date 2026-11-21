import { describe, expect, it } from 'vitest';
import { apply, hiveRates, initialState, keyOf, type Action, type GameState, type Hex } from './engine';
import { eq } from './num';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };

/** The opening hive with `cells` opened as well, reached by editing only the cell map. */
function opened(...cells: Hex[]): GameState {
  const s = initialState();
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    ...s,
    hive: { ...s.hive, cells: { ...s.hive.cells, ...extra }, allowance: { planets: { Sun: 3, Moon: 1 }, sigils: {} } },
  };
}

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('hiveRates', () => {
  it('makes 2 honey/s with Sol on A, next to the Heart', () => {
    const s = run(initialState(), place('Sol', A));
    expect(eq(hiveRates(s).honey, 2)).toBe(true);
  });

  it('strands Sol on B while A is empty: no route and no honey', () => {
    const rates = hiveRates(run(initialState(), place('Sol', B)));
    expect(eq(rates.honey, 0)).toBe(true);
    expect(rates.routes).toEqual([{ source: B, cells: null, tints: null }]);
  });

  it('routes Sol on B through a glyph on A', () => {
    const rates = hiveRates(run(initialState(), place('Sol', B), place('Luna', A)));
    expect(rates.routes.map((r) => r.cells)).toEqual([[B, A, { q: 0, r: 0 }]]);
  });

  it('carries the tint of the qi leaving each cell of a route: raw at Sol, Water from Luna on', () => {
    const [route] = hiveRates(run(initialState(), place('Sol', B), place('Luna', A))).routes;
    expect(route?.tints).toEqual([null, 'Water', 'Water']);
  });

  it('with Sol on B and Luna on A, fixes 30% of the 2 qi/s into Tide: 1.4 honey/s and 0.6 Tide/s', () => {
    const rates = hiveRates(run(initialState(), place('Sol', B), place('Luna', A)));
    expect(eq(rates.honey, 1.4)).toBe(true);
    expect(eq(rates.tide, 0.6)).toBe(true);
  });

  it('with Sol on A and Luna on B, passes no qi through Luna: 2 honey/s and no Tide', () => {
    const rates = hiveRates(run(initialState(), place('Sol', A), place('Luna', B)));
    expect(eq(rates.honey, 2)).toBe(true);
    expect(eq(rates.tide, 0)).toBe(true);
  });

  it('multiplies qi passing through a second Sol, adding that Sol’s own emission', () => {
    // Sol on B: 1 → ×2 at B → ×2 at A = 4; Sol on A: 1 → ×2 = 2.
    expect(eq(hiveRates(run(opened(), place('Sol', B), place('Sol', A))).honey, 6)).toBe(true);
  });

  it('reports no Tide without Luna, and no diversion yet', () => {
    const rates = hiveRates(run(initialState(), place('Sol', A)));
    expect(eq(rates.tide, 0)).toBe(true);
    expect(rates.diversion).toEqual({});
  });

  it('breaks ties between equal-length routes by the direction order E, NE, NW, W, SW, SE', () => {
    // From (1,1), both (1,0) (NW of it) and (0,1) (W of it) lie next to the Heart.
    const src = { q: 1, r: 1 };
    const s = run(opened(src, { q: 0, r: 1 }), place('Sol', src), place('Luna', { q: 0, r: 1 }), place('Sol', A));
    const route = hiveRates(s).routes.find((r) => keyOf(r.source) === '1,1');
    expect(route?.cells).toEqual([src, A, { q: 0, r: 0 }]);
  });

  describe('per cell', () => {
    it('reports the qi/s entering a glyph and the sources whose routes pass through it', () => {
      const { byCell } = hiveRates(run(initialState(), place('Sol', B), place('Luna', A)));
      expect(eq(byCell['1,0']!.through, 2)).toBe(true);
      expect(byCell['1,0']!.sources).toEqual([B]);
      // A source's own emission passes through it.
      expect(eq(byCell['2,0']!.through, 1)).toBe(true);
      expect(byCell['2,0']!.sources).toEqual([B]);
    });

    it('has no entry for a glyph no qi passes through, nor for the Heart', () => {
      const { byCell } = hiveRates(run(initialState(), place('Sol', A), place('Luna', B)));
      expect(byCell['2,0']).toBeUndefined();
      expect(byCell['0,0']).toBeUndefined();
    });

    it('sums the qi of every route through a cell', () => {
      // Sol on B (1 → 2) passes through Sol on A, which adds its own 1: 3 enters A.
      const { byCell } = hiveRates(run(opened(), place('Sol', B), place('Sol', A)));
      expect(eq(byCell['1,0']!.through, 3)).toBe(true);
      expect(byCell['1,0']!.sources).toEqual([B, A]);
    });

    it('reports each glyph’s own contribution: the Tide/s it fixes', () => {
      // Sol on B → Luna on A: 2 qi/s enters Luna, which fixes 30% of it in flow.
      const s = run(initialState(), place('Sol', B), place('Luna', A));
      const flow = hiveRates(s).byCell;
      expect(eq(flow['1,0']!.fixed, 0.6)).toBe(true);
      expect(eq(flow['2,0']!.fixed, 0)).toBe(true);
      // In a breather Luna fixes nothing.
      expect(eq(hiveRates(s, 'breather').byCell['1,0']!.fixed, 0)).toBe(true);
    });

    it('reports the honey/s each source makes at the Heart, zero when stranded', () => {
      expect(eq(hiveRates(run(initialState(), place('Sol', B), place('Luna', A))).bySource['2,0']!, 1.4)).toBe(true);
      expect(eq(hiveRates(run(initialState(), place('Sol', B))).bySource['2,0']!, 0)).toBe(true);
    });
  });

  it('is computed once per layout, not per tick', () => {
    const s = run(initialState(), place('Sol', A));
    const later: GameState = { ...s, credited: 99, clock: 5 };
    expect(hiveRates(later)).toBe(hiveRates(s));
  });
});

describe('placing glyphs', () => {
  const contents = (s: GameState) => s.hive.contents;

  it('places a glyph from the allowance onto an open cell while tending', () => {
    expect(contents(run(initialState(), place('Sol', A)))).toEqual({ '1,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } });
  });

  it.each<[string, GameState, Action]>([
    ['during flow', run(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 }, { type: 'beginFlow', habit: 'h1', minutes: 25, at: 0 }), place('Sol', A)],
    [
      'during a breather',
      { ...initialState(), session: { ...initialState().session, mode: 'breather' } },
      place('Sol', A),
    ],
    ['on the Heart', initialState(), place('Sol', { q: 0, r: 0 })],
    ['on a sealed cell', initialState(), place('Sol', { q: 0, r: 1 })],
    ['on an unmapped cell', initialState(), place('Sol', { q: 3, r: 0 })],
    ['off the hive', initialState(), place('Sol', { q: 9, r: 0 })],
    ['on an occupied cell', run(initialState(), place('Luna', A)), place('Sol', A)],
    ['beyond the allowance', run(initialState(), place('Sol', A)), place('Sol', B)],
  ])('leaves the state unchanged %s', (_, s, action) => {
    expect(apply(s, action)).toBe(s);
  });

  it('refuses a variety the hive holds no allowance for', () => {
    const s = initialState();
    expect(apply(s, { type: 'place', variety: 'Hermes', cell: A, at: 0 })).toBe(s);
  });

  it('moves a glyph to an empty open cell, keeping the allowance used once', () => {
    const s = run(initialState(), place('Sol', A), { type: 'move', from: A, to: B, at: 0 });
    expect(contents(s)).toEqual({ '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } });
    // Still one Sol placed of one allowed: another is refused.
    expect(apply(s, place('Sol', A))).toBe(s);
  });

  it.each<[string, GameState, Action]>([
    ['from an empty cell', initialState(), { type: 'move', from: A, to: B, at: 0 }],
    ['onto an occupied cell', run(initialState(), place('Sol', A), place('Luna', B)), { type: 'move', from: A, to: B, at: 0 }],
    ['onto itself', run(initialState(), place('Sol', A)), { type: 'move', from: A, to: A, at: 0 }],
    ['onto the Heart', run(initialState(), place('Sol', A)), { type: 'move', from: A, to: { q: 0, r: 0 }, at: 0 }],
    ['onto a sealed cell', run(initialState(), place('Sol', A)), { type: 'move', from: A, to: { q: 0, r: 1 }, at: 0 }],
    [
      'during flow',
      run(initialState(), place('Sol', A), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 }, { type: 'beginFlow', habit: 'h1', minutes: 25, at: 0 }),
      { type: 'move', from: A, to: B, at: 0 },
    ],
  ])('refuses a move %s', (_, s, action) => {
    expect(apply(s, action)).toBe(s);
  });

  it('swaps the glyphs on two cells, keeping the allowance', () => {
    const s = run(initialState(), place('Sol', A), place('Luna', B), { type: 'swap', a: A, b: B, at: 0 });
    expect(contents(s)).toEqual({
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
    });
    // The swap reroutes: Sol on B behind Luna on A is the first puzzle's layout.
    expect(eq(hiveRates(s).honey, 1.4)).toBe(true);
  });

  it.each<[string, GameState, Action]>([
    ['with an empty cell', run(initialState(), place('Sol', A)), { type: 'swap', a: A, b: B, at: 0 }],
    ['with itself', run(initialState(), place('Sol', A)), { type: 'swap', a: A, b: A, at: 0 }],
    ['with the Heart', run(initialState(), place('Sol', A)), { type: 'swap', a: A, b: { q: 0, r: 0 }, at: 0 }],
    [
      'during flow',
      run(initialState(), place('Sol', A), place('Luna', B), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 }, { type: 'beginFlow', habit: 'h1', minutes: 25, at: 0 }),
      { type: 'swap', a: A, b: B, at: 0 },
    ],
  ])('refuses a swap %s', (_, s, action) => {
    expect(apply(s, action)).toBe(s);
  });

  it('removes a glyph, returning it to the allowance', () => {
    const s = run(initialState(), place('Sol', A), { type: 'remove', cell: A, at: 0 });
    expect(contents(s)).toEqual({});
    expect(contents(apply(s, place('Sol', B)))).toEqual({ '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } });
  });

  it('refuses a remove from an empty cell or outside tending', () => {
    const empty = initialState();
    expect(apply(empty, { type: 'remove', cell: A, at: 0 })).toBe(empty);
    const flowing = run(initialState(), place('Sol', A), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 }, { type: 'beginFlow', habit: 'h1', minutes: 25, at: 0 });
    expect(apply(flowing, { type: 'remove', cell: A, at: 0 })).toBe(flowing);
  });
});
