/** The effects of the decans ♌ to ♓ (spec 07, #25): their shapes, lines and numbers. */
import { describe, expect, it } from 'vitest';
import { DECANS, shapeMet, shapeShare, type Content, type Hex } from './engine';
import { at, factor, HERMES, hiveOf, LUNA, RING, SOL } from './decan-shapes.test-helper';

/** ♌ to ♓ as chosen in #25: each one's shape (mechanics-citrinitas.md). */
const CHOSEN: Record<string, string> = {
  'Leo I': 'line', 'Leo II': 'triangle', 'Leo III': 'line',
  'Virgo I': 'triangle', 'Virgo II': 'ring', 'Virgo III': 'line',
  'Libra I': 'ring', 'Libra II': 'triangle', 'Libra III': 'line',
  'Scorpio I': 'triangle', 'Scorpio II': 'ring', 'Scorpio III': 'triangle',
  'Sagittarius I': 'triangle', 'Sagittarius II': 'triangle', 'Sagittarius III': 'line',
  'Capricorn I': 'triangle', 'Capricorn II': 'line', 'Capricorn III': 'ring',
  'Aquarius I': 'ring', 'Aquarius II': 'triangle', 'Aquarius III': 'ring',
  'Pisces I': 'triangle', 'Pisces II': 'line', 'Pisces III': 'triangle',
};

describe('the decans ♌ to ♓', () => {
  it('each have their chosen shape', () => {
    for (const [decan, shape] of Object.entries(CHOSEN)) expect(DECANS.find((d) => d.decan === decan)?.shape, decan).toBe(shape);
  });

  it('add a fixed share by shape, a ring most since it asks six glyphs: line +1, triangle +1.5, ring +3', () => {
    expect([shapeShare('line'), shapeShare('triangle'), shapeShare('ring')]).toEqual([1, 1.5, 3]);
  });

  it('give rings only to ☉, ☽ and ♀, whose allowance runs largest', () => {
    const rings = DECANS.filter((d) => d.shape === 'ring').map((d) => d.ruler);
    expect(new Set(rings)).toEqual(new Set(['Sun', 'Moon', 'Venus']));
  });

  it('write their effect line from shape, ruler and share', () => {
    const line = (decan: string) => DECANS.find((d) => d.decan === decan)!.line;
    expect(line('Leo I')).toBe('Routes through three ♄ in a line: ♄ qi +100%');
    expect(line('Leo II')).toBe('Routes through three ♃ in a triangle: ♃ qi +150%');
    expect(line('Virgo II')).toBe('Routes through six ♀ ringing a cell: ♀ qi +300%');
  });
});

describe('a ♌–♓ decan of each shape on the hive', () => {
  // Sol runs straight to the Heart along r = 0 through every glyph laid beside it.
  it('a line (♍ III, ☿): met by three ☿ in a line, the route ×3 with ♉ I, ☿’s other line', () => {
    const line = hiveOf([[at(4, 0), SOL], [at(3, 0), HERMES], [at(2, 0), HERMES], [at(1, 0), HERMES]]);
    expect(shapeMet(line, 'Virgo III')).toBe(true);
    expect(factor(line)).toBeCloseTo(3, 9);
  });

  it('a line not met: two ☿ in a line and one bent off leave the route unchanged', () => {
    const bent = hiveOf([[at(3, 0), SOL], [at(2, 0), HERMES], [at(1, 0), HERMES], [at(1, -1), HERMES]]);
    expect(shapeMet(bent, 'Virgo III')).toBe(false);
    expect(factor(bent)).toBeCloseTo(1, 9);
  });

  it('a triangle (♐ II, ☽): met by three mutually adjacent ☽, the route ×4 with ♉ II, ☽’s other triangle', () => {
    const triangle = hiveOf([[at(3, 0), SOL], [at(2, 0), LUNA], [at(1, 0), LUNA], [at(2, -1), LUNA]]);
    expect(shapeMet(triangle, 'Sagittarius II')).toBe(true);
    expect(factor(triangle)).toBeCloseTo(4, 9);
  });

  it('a triangle not met: three ☽ in a line make none, and the route is unchanged', () => {
    const line = hiveOf([[at(4, 0), SOL], [at(3, 0), LUNA], [at(2, 0), LUNA], [at(1, 0), LUNA]]);
    expect(shapeMet(line, 'Sagittarius II')).toBe(false);
    expect(factor(line)).toBeCloseTo(1, 9);
  });

  it('a ring (♎ I, ☽): met by six ☽ around one cell, the route ×10 with ♋ III and ♒ III, ☽’s other rings', () => {
    const ring = hiveOf([[at(4, 0), SOL], ...RING.map((c) => [c, LUNA] as [Hex, Content])]);
    expect(shapeMet(ring, 'Libra I')).toBe(true);
    expect(factor(ring)).toBeCloseTo(10, 9);
  });

  it('a ring not met: five ☽ around one cell leave the route unchanged', () => {
    const open = hiveOf([[at(4, 0), SOL], ...RING.slice(0, 5).map((c) => [c, LUNA] as [Hex, Content])]);
    expect(shapeMet(open, 'Libra I')).toBe(false);
    expect(factor(open)).toBeCloseTo(1, 9);
  });
});
