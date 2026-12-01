/**
 * The six qi hues told apart at mote size (#100): raw qi and one per element,
 * each against the ground and against each other, by CIEDE2000 colour
 * difference. A mote is a dot a few pixels across (smaller still at 0.8×
 * zoom), where hue differences shrink, so the floors are set well above a
 * just-noticeable difference.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deltaE, lab } from './colour.test-helper';

const HUES = ['qi', 'fire', 'water', 'air', 'earth', 'spirit'] as const;
const ELEMENTS = HUES.filter((h) => h !== 'qi');

/** A colour token's `#rrggbb` value as `:root` in style.css declares it. */
const token = (name: string): string => readFileSync(join(import.meta.dirname, 'style.css'), 'utf8').match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))![1]!.toLowerCase();

describe('the qi hues on the map (#100)', () => {
  it('each stands well off the ground (ΔE00 ≥ 40)', () => {
    for (const h of HUES) expect(deltaE(token(h), token('ground')), h).toBeGreaterThanOrEqual(40);
  });

  it('each pair is told apart at mote size (ΔE00 ≥ 15)', () => {
    for (const [i, a] of HUES.entries()) for (const b of HUES.slice(i + 1)) expect(deltaE(token(a), token(b)), `${a}–${b}`).toBeGreaterThanOrEqual(15);
  });

  it('each element hue stands well off the gold line (ΔE00 ≥ 15), so no element colour reads as the grid (spec 13)', () => {
    for (const h of ELEMENTS) expect(deltaE(token(h), token('gold')), h).toBeGreaterThanOrEqual(15);
  });

  it('draws Air as an orange, Mercury’s colour, and Fire toward crimson rose (spec 13)', () => {
    const hue = (hex: string) => {
      const [, a, b] = lab(hex);
      return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
    };
    // CIELAB hue angle: orange sits between red (~40°) and yellow (~90°); crimson rose below red.
    expect(hue(token('air'))).toBeGreaterThan(50);
    expect(hue(token('air'))).toBeLessThan(75);
    expect(hue(token('fire'))).toBeLessThan(25);
  });

  it('draws Earth deeper and more saturated than the green (#7a9a52) play found hard to tell from raw qi', () => {
    const [L, a, b] = lab(token('earth'));
    const [L0, a0, b0] = lab('#7a9a52');
    expect(L).toBeLessThan(L0);
    expect(Math.hypot(a, b)).toBeGreaterThan(Math.hypot(a0, b0));
    // The old green stood ΔE00 26 off raw qi, and read as raw qi in play.
    expect(deltaE(token('earth'), token('qi'))).toBeGreaterThanOrEqual(35);
  });

  it('draws a highlighted path in a violet of its own, apart from every qi hue, the gold and the ground (spec 13, the Highlight Exception)', () => {
    const [, a, b] = lab(token('highlight'));
    const angle = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
    // CIELAB hue angle: violet sits between blue (~280°) and magenta (~330°).
    expect(angle).toBeGreaterThan(280);
    expect(angle).toBeLessThan(330);
    expect(deltaE(token('highlight'), token('ground'))).toBeGreaterThanOrEqual(40);
    for (const h of [...HUES, 'gold'] as const) expect(deltaE(token('highlight'), token(h)), h).toBeGreaterThanOrEqual(15);
  });

  it('records the highlight in DESIGN.md as style.css draws it', () => {
    const design = readFileSync(join(import.meta.dirname, '../../DESIGN.md'), 'utf8');
    expect(design.match(/^ {2}highlight: "(#[0-9a-f]{6})"/im)?.[1]?.toLowerCase()).toBe(token('highlight'));
    expect(design).toMatch(/^- The Highlight Exception\. Violet means a highlighted path and nothing else; it appears only while a highlight is on\./m);
  });

  it('records each hue in DESIGN.md as style.css draws it', () => {
    const design = readFileSync(join(import.meta.dirname, '../../DESIGN.md'), 'utf8');
    for (const h of HUES) {
      const name = h === 'qi' ? 'qi-raw' : `element-${h}`;
      expect(design.match(new RegExp(`^  ${name}: "(#[0-9a-f]{6})"`, 'mi'))?.[1]?.toLowerCase(), name).toBe(token(h));
    }
  });
});
