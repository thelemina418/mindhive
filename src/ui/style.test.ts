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

  it('draw the Almanac’s 30-day chart in gold line on a visible baseline, never as fills', () => {
    expect(value('.almanac .chart-bars i', 'background')).toBeUndefined();
    expect(value('.almanac .chart-bars i', 'border-left')).toMatch(/var\(--gold\)/);
    expect(value('.almanac .chart-bars', 'border-bottom')).toMatch(/1px solid var\(--gold\)/);
    // Today at full strength, every other day quieter.
    expect(value('.almanac .chart-bars i', 'opacity')).toBeDefined();
    expect(value('.almanac .chart-bars i.today', 'opacity')).toBe('1');
  });

  it('hide a view heading from sight but not from a screen reader', () => {
    expect(value('.visually-hidden', 'position')).toBe('absolute');
    expect(value('.visually-hidden', 'clip-path')).toBe('inset(50%)');
    expect(value('.visually-hidden', 'display')).toBeUndefined();
  });

  it('draw the target’s trace, the hatching and the selection as strokes, never as a fill', () => {
    for (const sel of ['.cell .trace', '.cell .hatch', '.selection']) {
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

// Spec 07: Spirit has its own hue, and nothing else is drawn in it but Spirit qi and Spirit's symbol (spec 10).
describe('the stylesheets hold Spirit’s hue to Spirit', () => {
  it('declare a --spirit token on :root, and the Spirit qi dot is drawn in it', () => {
    expect(value(':root', '--spirit')).toMatch(/^#[0-9a-f]{3,8}$/i);
    expect(cssRules().find((r) => r.sel.split(',').map((x) => x.trim()).includes('.qi.spirit'))?.body).toMatch(/--hue\s*:\s*var\(--spirit\)/);
    expect(value('.qi', 'fill')).toBe('var(--hue)');
  });

  it('use var(--spirit) in no other rule than Spirit’s symbol and Spirit qi, dot or mote', () => {
    const using = cssRules()
      .filter((r) => /var\(--spirit\)/.test(r.body))
      .flatMap((r) => r.sel.split(',').map((x) => x.trim()));
    expect(using.sort()).toEqual(['.element.spirit', '.mote.spirit', '.qi.spirit']);
  });

  it('give --spirit a hue of its own, shared with no other token', () => {
    const root = cssRules().find((r) => r.sel === ':root')!.body;
    const tokens = [...root.matchAll(/(--[a-z-]+)\s*:\s*([^;]+)/g)].map(([, name, v]) => ({ name, v: v!.trim().toLowerCase() }));
    const spirit = tokens.find((t) => t.name === '--spirit')!;
    expect(tokens.filter((t) => t.v === spirit.v).map((t) => t.name)).toEqual(['--spirit']);
  });
});

// Spec 13, the Highlight Exception: violet means a highlighted path and nothing else.
describe('the stylesheets hold violet to highlighted paths', () => {
  it('use var(--highlight) in no other rule than a highlighted path’s lines and letter, on the map and in the strip', () => {
    const using = cssRules()
      .filter((r) => /var\(--highlight\)/.test(r.body))
      .flatMap((r) => r.sel.split(',').map((x) => x.trim()));
    expect(using.sort()).toEqual(['.path.highlight .letter', '.path.highlight line', '.paths-strip button.highlight']);
  });

  it('draw a path a held glyph would break dashed and faint, in gold', () => {
    expect(value('.path.broken line', 'stroke-dasharray')).toBeDefined();
    expect(Number(value('.path.broken line', 'opacity'))).toBeLessThan(0.35);
    expect(cssRules().find((r) => r.sel.includes('.path.broken'))?.body).not.toMatch(/--highlight/);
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

/*
 * #190: a new selection remounts the Inspector (it is keyed by what it reads),
 * and a zodiac cell's click both selects and buys. Fading the panel itself
 * took its ground backing to opacity 0 with it, so the map showed through for
 * 150ms on every such buy. Only the contents fade in; the panel stands.
 */
describe('the Inspector fades its contents in, never its panel', () => {
  const fades = (body: string) => /animation\s*:[^;]*fade-in/.test(body);
  const plain = cssRules().filter((r) => !r.media);

  it('gives no rule naming the panel itself the fade-in', () => {
    const panel = plain.filter((r) => r.sel.split(',').some((s) => /(^|\s)\.inspector$/.test(s.trim())));
    expect(panel.filter((r) => fades(r.body)).map((r) => r.sel)).toEqual([]);
  });

  it('fades in each of its contents on a new selection', () => {
    expect(plain.some((r) => r.sel.split(',').some((s) => s.trim() === '.inspector > *') && fades(r.body))).toBe(true);
  });
});
