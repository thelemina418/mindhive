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
  it('draw a box-shadow only as the control rule (hover, pressed) and the picked planet-row readout', () => {
    const allowed = ['button:hover', 'button:active', '.planet-row button.picked'];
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

  it('draw the target’s outline heavier than any other sealed cell’s, below the Inspector’s', () => {
    const sealed = Number(value('.cell.qliphah .outline', 'stroke-width'));
    const target = Number(value('.cell.target .outline', 'stroke-width'));
    const inspected = Number(value('.cell.inspected .outline', 'stroke-width'));
    expect(target).toBeGreaterThan(sealed);
    expect(target).toBeLessThan(inspected);
    // Same specificity: the later rule wins, so an inspected target still reads as inspected.
    const order = (sel: string) => cssRules().findIndex((r) => r.sel === sel);
    expect(order('.cell.target .outline')).toBeGreaterThan(order('.cell.qliphah .outline'));
    expect(order('.cell.target .outline')).toBeLessThan(order('.cell.inspected .outline'));
  });

  it('draw the unseen dot as a mark of text, not a filled round shape', () => {
    const sel = 'button[data-unseen]::after';
    expect(value(sel, 'content')).toBeTruthy();
    expect(value(sel, 'background')).toBeUndefined();
    expect(value(sel, 'border-radius')).toBeUndefined();
  });
});

// Spec 07: Spirit has its own hue, and nothing else is drawn in it but Spirit qi and Spirit's symbol (spec 10).
describe('the stylesheets hold Spirit’s hue to Spirit', () => {
  it('declare a --spirit token on :root, and the Spirit qi dot is drawn in it', () => {
    expect(value(':root', '--spirit')).toMatch(/^#[0-9a-f]{3,8}$/i);
    expect(value('.qi.spirit', 'fill')).toBe('var(--spirit)');
  });

  it('use var(--spirit) in no other rule than Spirit’s symbol', () => {
    const using = cssRules()
      .filter((r) => /var\(--spirit\)/.test(r.body))
      .map((r) => r.sel);
    expect(using.sort()).toEqual(['.element.spirit', '.qi.spirit']);
  });

  it('give --spirit a hue of its own, shared with no other token', () => {
    const root = cssRules().find((r) => r.sel === ':root')!.body;
    const tokens = [...root.matchAll(/(--[a-z-]+)\s*:\s*([^;]+)/g)].map(([, name, v]) => ({ name, v: v!.trim().toLowerCase() }));
    const spirit = tokens.find((t) => t.name === '--spirit')!;
    expect(tokens.filter((t) => t.v === spirit.v).map((t) => t.name)).toEqual(['--spirit']);
  });
});

// Spec 07: the Abyss and the Supernals mark are drawn in gold and ground only.
describe('the stylesheets draw the Abyss in gold and ground only', () => {
  it('fill the Abyss ring with the ground and outline it in gold', () => {
    expect(value('.cell.abyss .outline', 'fill')).toBe('var(--ground)');
    expect(value('.cell.abyss .outline', 'stroke')).toBe('var(--gold)');
  });

  it('draw the three Supernal points in gold, dim', () => {
    expect(value('.cell .supernal', 'fill')).toBe('var(--gold)');
    expect(Number(value('.cell .supernal', 'opacity'))).toBeLessThan(1);
  });

  it('draw a lit Supernal point in full gold (#36)', () => {
    expect(Number(value('.cell .supernal.lit', 'opacity'))).toBe(1);
  });
});
