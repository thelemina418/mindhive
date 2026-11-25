/** The decans' shapes on the hive (spec 07): met versus not met, in `hiveRates`. */
import { describe, expect, it } from 'vitest';
import { type CellState, cellsWithin, hiveRates, initialState, keyOf, shapeMet, type Content, type DecanLevels, type GameState, type Hex, type Hive } from './engine';

const SOL: Content = { kind: 'glyph', planet: 'Sun', variety: 'Sol' };
const HERMES: Content = { kind: 'glyph', planet: 'Mercury', variety: 'Hermes' };
const LUNA: Content = { kind: 'glyph', planet: 'Moon', variety: 'Luna' };

/** A radius-4 hive, every cell open, so nothing drains, holding `glyphs`, set into the contents directly. */
function hiveOf(glyphs: readonly [Hex, Content][]): Hive {
  const { hive } = initialState();
  const cells = Object.fromEntries(cellsWithin(4).map((c): [string, CellState] => [keyOf(c), keyOf(c) === '0,0' ? { kind: 'heart' } : { kind: 'open' }]));
  return { ...hive, maxRadius: 4, cells, contents: Object.fromEntries(glyphs.map(([c, g]) => [keyOf(c), g])) };
}

/** Honey/s with `decans` over honey/s with none, on the same hive. */
const factor = (hive: Hive, decans: DecanLevels): number => {
  const state = { ...initialState(), hive } as GameState;
  return hiveRates({ ...state, decans }).honey.toNumber() / hiveRates({ ...state, decans: {} }).honey.toNumber();
};

const at = (q: number, r: number): Hex => ({ q, r });

describe('a line of three (♉ I, ☿)', () => {
  // Sol on (4,0) runs to the Heart through Hermes on (3,0), (2,0) and (1,0).
  const line = hiveOf([[at(4, 0), SOL], [at(3, 0), HERMES], [at(2, 0), HERMES], [at(1, 0), HERMES]]);

  it('is met by three ☿ in a straight line, and multiplies a route through it by 1 + 0.2 × level', () => {
    expect(shapeMet(line, 'Taurus I')).toBe(true);
    expect(factor(line, { 'Taurus I': 2 })).toBeCloseTo(1.4, 9);
  });

  it('is not met by two in a line and one beside them, and the route is unchanged', () => {
    const bent = hiveOf([[at(3, 0), SOL], [at(2, 0), HERMES], [at(1, 0), HERMES], [at(1, -1), HERMES]]);
    expect(shapeMet(bent, 'Taurus I')).toBe(false);
    expect(factor(bent, { 'Taurus I': 2 })).toBeCloseTo(1, 9);
  });

  it('does nothing for a route that does not pass through the line', () => {
    const apart = hiveOf([[at(2, 0), SOL], [at(1, 0), HERMES], [at(-1, 3), HERMES], [at(-2, 3), HERMES], [at(-3, 3), HERMES]]);
    expect(shapeMet(apart, 'Taurus I')).toBe(true);
    expect(factor(apart, { 'Taurus I': 2 })).toBeCloseTo(1, 9);
  });
});

describe('a triangle of three (♋ II, ☿)', () => {
  it('is met by three mutually adjacent ☿, and multiplies a route through it by 1 + 0.3 × level', () => {
    const triangle = hiveOf([[at(3, 0), SOL], [at(2, 0), HERMES], [at(1, 0), HERMES], [at(2, -1), HERMES]]);
    expect(shapeMet(triangle, 'Cancer II')).toBe(true);
    expect(factor(triangle, { 'Cancer II': 1 })).toBeCloseTo(1.3, 9);
  });
});

describe('a ring of six (♋ III, ☽)', () => {
  const RING = [at(3, 0), at(3, -1), at(2, -1), at(1, 0), at(1, 1), at(2, 1)];

  it('is met by six ☽ around one cell, and multiplies a route through it by 1 + 0.6 × level', () => {
    const ring = hiveOf([[at(4, 0), SOL], ...RING.map((c) => [c, LUNA] as [Hex, Content])]);
    expect(shapeMet(ring, 'Cancer III')).toBe(true);
    expect(factor(ring, { 'Cancer III': 1 })).toBeCloseTo(1.6, 9);
  });

  it('is not met by five, and the route through them is unchanged', () => {
    const open = hiveOf([[at(4, 0), SOL], ...RING.slice(0, 5).map((c) => [c, LUNA] as [Hex, Content])]);
    expect(shapeMet(open, 'Cancer III')).toBe(false);
    expect(factor(open, { 'Cancer III': 1 })).toBeCloseTo(1, 9);
  });
});

describe('two decans of one planet', () => {
  it('sum into one factor once per route: ☿ line 0.2 and triangle 0.3 give ×1.5, not ×1.56', () => {
    const both = hiveOf([[at(4, 0), SOL], [at(3, 0), HERMES], [at(2, 0), HERMES], [at(1, 0), HERMES], [at(2, -1), HERMES]]);
    expect(factor(both, { 'Taurus I': 1, 'Cancer II': 1 })).toBeCloseTo(1.5, 9);
  });

  it('stand apart from the sign levels: the ruler multiplier and the decans multiply', () => {
    const line = hiveOf([[at(4, 0), SOL], [at(3, 0), HERMES], [at(2, 0), HERMES], [at(1, 0), HERMES]]);
    const state = { ...initialState(), hive: line, zodiac: { Gemini: 2 } };
    const ratio = hiveRates({ ...state, decans: { 'Taurus I': 1 } }).honey.toNumber() / hiveRates({ ...state, decans: {} }).honey.toNumber();
    expect(ratio).toBeCloseTo(1.2, 9);
  });
});
