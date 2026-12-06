/** The decans' shapes on the hive (spec 07, #208): a decan lights where its shape is formed, and multiplies routes through it. */
import { describe, expect, it } from 'vitest';
import { decansAt, keyOf, litDecans, shapeMet, type Content, type Hex, type Hive } from './engine';
import { at, factor, HERMES, hiveOf, inArc, LUNA, RING, SOL } from './decan-shapes.test-helper';

// ☿ rules two line decans (♉ I, ♍ III) and three triangle decans (♋ II, ♐ I, ♒ II): one shape lights all of its kind.
describe('a line of three (♉ I and ♍ III, ☿)', () => {
  // Sol on (4,0) runs to the Heart through Hermes on (3,0), (2,0) and (1,0).
  const line = hiveOf([[at(4, 0), SOL], [at(3, 0), HERMES], [at(2, 0), HERMES], [at(1, 0), HERMES]]);

  it('is met by three ☿ in a straight line, and adds +1 a ☿ line decan to a route through it: ×3', () => {
    expect(shapeMet(line, 'Taurus I')).toBe(true);
    expect(factor(line)).toBeCloseTo(3, 9);
  });

  it('is not met by two in a line and one beside them, and the route is unchanged', () => {
    const bent = hiveOf([[at(3, 0), SOL], [at(2, 0), HERMES], [at(1, 0), HERMES], [at(1, -1), HERMES]]);
    expect(shapeMet(bent, 'Taurus I')).toBe(false);
    expect(factor(bent)).toBeCloseTo(1, 9);
  });

  it('does nothing for a route that does not pass through the line', () => {
    const apart = hiveOf([[at(2, 0), SOL], [at(1, 0), HERMES], [at(-1, 3), HERMES], [at(-2, 3), HERMES], [at(-3, 3), HERMES]]);
    expect(shapeMet(apart, 'Taurus I')).toBe(true);
    expect(factor(apart)).toBeCloseTo(1, 9);
  });
});

describe('a triangle of three (♋ II, ♐ I and ♒ II, ☿)', () => {
  it('is met by three mutually adjacent ☿, and adds +1.5 a ☿ triangle decan to a route through it: ×5.5', () => {
    // No three of them in a line, so the line decans stay dark.
    const triangle = hiveOf([[at(3, 0), SOL], [at(2, 0), HERMES], [at(1, 0), HERMES], [at(2, -1), HERMES]]);
    expect(shapeMet(triangle, 'Cancer II')).toBe(true);
    expect(factor(triangle)).toBeCloseTo(5.5, 9);
  });
});

describe('a ring of six (♋ III, ☽)', () => {
  it('is met by six ☽ around one cell, and multiplies a route through it ×4 for each ☽ ring decan', () => {
    // ☽ rules three ring decans, ♋ III, ♎ I and ♒ III: one ring lights all three, 1 + 3 × 3. Its ☽ hold no triangle.
    const ring = hiveOf([[at(4, 0), SOL], ...RING.map((c) => [c, LUNA] as [Hex, Content])]);
    expect(shapeMet(ring, 'Cancer III')).toBe(true);
    expect(litDecans(inArc(ring, 'Citrinitas')).map((d) => d.decan)).toEqual(['Cancer III', 'Libra I', 'Aquarius III']);
    expect(factor(ring)).toBeCloseTo(10, 9);
  });

  it('is not met by five, and the route through them is unchanged by any ring', () => {
    const open = hiveOf([[at(4, 0), SOL], ...RING.slice(0, 5).map((c) => [c, LUNA] as [Hex, Content])]);
    expect(shapeMet(open, 'Cancer III')).toBe(false);
    expect(factor(open)).toBeCloseTo(1, 9);
  });
});

describe('two decans of one planet', () => {
  it('sum into one factor once per route: two ☿ lines and three ☿ triangles give 1 + 2 + 4.5, ×7.5, not 3 × 5.5', () => {
    const both = hiveOf([[at(4, 0), SOL], [at(3, 0), HERMES], [at(2, 0), HERMES], [at(1, 0), HERMES], [at(2, -1), HERMES]]);
    expect(factor(both)).toBeCloseTo(7.5, 9);
  });
});

describe('lit decans', () => {
  const line = hiveOf([[at(4, 0), SOL], [at(3, 0), HERMES], [at(2, 0), HERMES], [at(1, 0), HERMES]]);

  /** Each lit decan's instances, as their cells' keys sorted. */
  const lit = (hive: Hive) => litDecans(inArc(hive, 'Citrinitas')).map((d) => [d.decan, d.shapes.map((cells) => cells.map(keyOf).sort())]);

  it('are the decans whose shape stands on the hive, in zodiac order, each with the cells of every instance of it', () => {
    expect(lit(line)).toEqual([
      ['Taurus I', [['1,0', '2,0', '3,0']]],
      ['Virgo III', [['1,0', '2,0', '3,0']]],
    ]);
  });

  it('count each instance once, however many of its glyphs find it', () => {
    const triangle = hiveOf([[at(2, 0), HERMES], [at(1, 0), HERMES], [at(2, -1), HERMES]]);
    expect(lit(triangle).map(([, shapes]) => shapes)).toEqual([[['1,0', '2,-1', '2,0']], [['1,0', '2,-1', '2,0']], [['1,0', '2,-1', '2,0']]]);
  });

  it('name, at a cell, the decans whose shape it is part of', () => {
    const state = inArc(line, 'Citrinitas');
    expect(decansAt(state, at(2, 0))).toEqual(['Taurus I', 'Virgo III']);
    expect(decansAt(state, at(4, 0))).toEqual([]);
  });

  it('are none before Citrinitas, and nothing changes the route there', () => {
    expect(litDecans(inArc(line, 'Albedo'))).toEqual([]);
  });
});
