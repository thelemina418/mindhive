/** The effects of the decans ♌ to ♓ (spec 07, #25): their shapes, lines and numbers. */
import { describe, expect, it } from 'vitest';
import { DECANS, shapeMet, TUNING, type Content, type Decan, type Hex } from './engine';
import { at, factor, HERMES, hiveOf, LUNA, RING, SOL } from './decan-shapes.test-helper';

/** ♌ to ♓ as chosen in #25: shape and bonus a level (mechanics-citrinitas.md). */
const CHOSEN: Record<string, readonly [string, number]> = {
  'Leo I': ['line', 0.2], 'Leo II': ['triangle', 0.3], 'Leo III': ['line', 0.2],
  'Virgo I': ['triangle', 0.3], 'Virgo II': ['ring', 0.6], 'Virgo III': ['line', 0.2],
  'Libra I': ['ring', 0.6], 'Libra II': ['triangle', 0.3], 'Libra III': ['line', 0.2],
  'Scorpio I': ['triangle', 0.3], 'Scorpio II': ['ring', 0.6], 'Scorpio III': ['triangle', 0.3],
  'Sagittarius I': ['triangle', 0.3], 'Sagittarius II': ['triangle', 0.3], 'Sagittarius III': ['line', 0.2],
  'Capricorn I': ['triangle', 0.3], 'Capricorn II': ['line', 0.2], 'Capricorn III': ['ring', 0.6],
  'Aquarius I': ['ring', 0.6], 'Aquarius II': ['triangle', 0.3], 'Aquarius III': ['ring', 0.6],
  'Pisces I': ['triangle', 0.3], 'Pisces II': ['line', 0.2], 'Pisces III': ['triangle', 0.3],
};

describe('the decans ♌ to ♓', () => {
  it('each have their chosen shape and its bonus a level', () => {
    for (const [decan, [shape, bonus]] of Object.entries(CHOSEN)) {
      expect(DECANS.find((d) => d.decan === decan)?.shape, decan).toBe(shape);
      expect(TUNING.decans[decan as Decan].bonus, decan).toBe(bonus);
    }
  });

  it('each have a base and a growth', () => {
    for (const decan of Object.keys(CHOSEN)) {
      const { base, growth } = TUNING.decans[decan as Decan];
      expect(base, decan).toBeGreaterThan(0);
      expect(growth, decan).toBeGreaterThan(1);
    }
  });

  it('give rings only to ☉, ☽ and ♀, whose allowance runs largest', () => {
    const rings = DECANS.filter((d) => d.shape === 'ring').map((d) => d.ruler);
    expect(new Set(rings)).toEqual(new Set(['Sun', 'Moon', 'Venus']));
  });

  it('write their effect line from shape, ruler and bonus', () => {
    const line = (decan: string) => DECANS.find((d) => d.decan === decan)!.line;
    expect(line('Leo I')).toBe('Routes through three ♄ in a line: ♄ qi +20% a level');
    expect(line('Leo II')).toBe('Routes through three ♃ in a triangle: ♃ qi +30% a level');
    expect(line('Virgo II')).toBe('Routes through six ♀ ringing a cell: ♀ qi +60% a level');
  });
});

describe('a ♌–♓ decan of each shape on the hive', () => {
  // Sol runs straight to the Heart along r = 0 through every glyph laid beside it.
  it('a line (♍ III, ☿): met by three ☿ in a line, the route ×(1 + 0.2 × level)', () => {
    const line = hiveOf([[at(4, 0), SOL], [at(3, 0), HERMES], [at(2, 0), HERMES], [at(1, 0), HERMES]]);
    expect(shapeMet(line, 'Virgo III')).toBe(true);
    expect(factor(line, { 'Virgo III': 3 })).toBeCloseTo(1.6, 9);
  });

  it('a line not met: two ☿ in a line and one bent off leave the route unchanged', () => {
    const bent = hiveOf([[at(3, 0), SOL], [at(2, 0), HERMES], [at(1, 0), HERMES], [at(2, -1), HERMES]]);
    expect(shapeMet(bent, 'Virgo III')).toBe(false);
    expect(factor(bent, { 'Virgo III': 3 })).toBeCloseTo(1, 9);
  });

  it('a triangle (♐ II, ☽): met by three mutually adjacent ☽, the route ×(1 + 0.3 × level)', () => {
    const triangle = hiveOf([[at(3, 0), SOL], [at(2, 0), LUNA], [at(1, 0), LUNA], [at(2, -1), LUNA]]);
    expect(shapeMet(triangle, 'Sagittarius II')).toBe(true);
    expect(factor(triangle, { 'Sagittarius II': 2 })).toBeCloseTo(1.6, 9);
  });

  it('a triangle not met: three ☽ in a line make none, and the route is unchanged', () => {
    const line = hiveOf([[at(4, 0), SOL], [at(3, 0), LUNA], [at(2, 0), LUNA], [at(1, 0), LUNA]]);
    expect(shapeMet(line, 'Sagittarius II')).toBe(false);
    expect(factor(line, { 'Sagittarius II': 2 })).toBeCloseTo(1, 9);
  });

  it('a ring (♎ I, ☽): met by six ☽ around one cell, the route ×(1 + 0.6 × level)', () => {
    const ring = hiveOf([[at(4, 0), SOL], ...RING.map((c) => [c, LUNA] as [Hex, Content])]);
    expect(shapeMet(ring, 'Libra I')).toBe(true);
    expect(factor(ring, { 'Libra I': 1 })).toBeCloseTo(1.6, 9);
  });

  it('a ring not met: five ☽ around one cell leave the route unchanged', () => {
    const open = hiveOf([[at(4, 0), SOL], ...RING.slice(0, 5).map((c) => [c, LUNA] as [Hex, Content])]);
    expect(shapeMet(open, 'Libra I')).toBe(false);
    expect(factor(open, { 'Libra I': 1 })).toBeCloseTo(1, 9);
  });
});
