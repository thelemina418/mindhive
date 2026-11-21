import { describe, expect, it } from 'vitest';
import { cssRules } from './css.test-helper';

/** The declared value of `prop` in the rule for exactly `sel`, or undefined. */
const value = (sel: string, prop: string) =>
  cssRules()
    .find((r) => r.sel === sel)
    ?.body.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`))?.[1]
    ?.trim();

// DESIGN.md, Elevation: depth is a stroke, never a shadow.
describe('the stylesheets keep the Burin Rule', () => {
  it('draw a box-shadow only as the control rule (hover, pressed) and the picked allowance readout', () => {
    const allowed = ['button:hover', 'button:active', '.allowance button.picked'];
    const shadowed = cssRules()
      .filter((r) => /box-shadow\s*:\s*(?!none\b)\S/.test(r.body))
      .map((r) => r.sel);
    expect(shadowed.filter((sel) => !allowed.includes(sel))).toEqual([]);
  });

  it('draw the Almanac’s day bars as lines, never as fills', () => {
    expect(value('.almanac .strip i', 'background')).toBeUndefined();
    expect(value('.almanac .strip i', 'border-left')).toMatch(/var\(--gold\)/);
  });

  it('draw the target’s resistance bar as strokes, never as a fill', () => {
    for (const sel of ['.cell .bar', '.cell .bar-fill']) {
      expect(value(sel, 'fill'), sel).toBe('none');
      expect(value(sel, 'stroke'), sel).toBe('var(--gold)');
    }
  });

  it('draw the unseen dot as a mark of text, not a filled round shape', () => {
    const sel = 'button[data-unseen]::after';
    expect(value(sel, 'content')).toBeTruthy();
    expect(value(sel, 'background')).toBeUndefined();
    expect(value(sel, 'border-radius')).toBeUndefined();
  });
});
