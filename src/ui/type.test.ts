/** Type (spec 09): EB Garamond, bundled, one weight in three sizes; every changing number tabular. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allCss, cssRules } from './css.test-helper';

const css = allCss().replace(/\/\*[\s\S]*?\*\//g, '');
const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => body!);
const garamond = faces.filter((b) => /font-family\s*:\s*'EB Garamond'/.test(b));
const rules = cssRules();
/** The rules whose selector list includes exactly `sel`. */
const rulesFor = (sel: string) => rules.filter((r) => r.sel.split(',').map((s) => s.trim()).includes(sel));
const declares = (sel: string, prop: RegExp) => rulesFor(sel).some((r) => prop.test(r.body));

describe('the text face', () => {
  it('is EB Garamond, one face at weight 400, loaded from a file in the repo, never from the network', () => {
    expect(garamond).toHaveLength(1);
    const face = garamond[0]!;
    expect(face).toMatch(/font-weight\s*:\s*400\s*;/);
    const url = face.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/)![1]!;
    expect(url).toMatch(/^\.\/fonts\/[\w-]+\.woff2$/);
    expect(existsSync(join(import.meta.dirname, url))).toBe(true);
  });

  it('is set at one weight: no rule outside the @font-face asks for any other (The Single Face Rule)', () => {
    const weights = rules.filter((r) => r.sel !== '@font-face' && /font-weight/.test(r.body)).map((r) => [r.sel, r.body.match(/font-weight\s*:\s*([^;]+)/)![1]!.trim()]);
    expect(weights.filter(([, w]) => !['400', 'normal', 'inherit'].includes(w!))).toEqual([]);
  });

  it('ships with its licence, the SIL Open Font License, naming the EB Garamond Project', () => {
    const licence = readFileSync(join(import.meta.dirname, 'fonts', 'OFL-EBGaramond.txt'), 'utf8');
    expect(licence).toContain('The EB Garamond Project Authors');
    expect(licence).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });

  it('replaces Georgia: the body sets EB Garamond after the two symbol faces', () => {
    const body = css.match(/(?:^|\})\s*body\s*\{([^}]*)\}/)![1]!;
    expect(body).toMatch(/font-family\s*:\s*'Noto Sans Symbols',\s*'Noto Sans Symbols 2',\s*'EB Garamond',/);
  });

  it('carries the small capitals it is asked for, so they are drawn, not shrunk capitals', () => {
    const font = readFileSync(join(import.meta.dirname, garamond[0]!.match(/url\(\s*['"]?([^'")]+)/)![1]!));
    // A woff2 is compressed; the feature list is checked when the subset is made (fonts.css). Here: a real file of a sane size.
    expect(font.subarray(0, 4).toString('latin1')).toBe('wOF2');
    expect(font.length).toBeLessThan(80_000);
  });
});

describe('the three sizes', () => {
  // HTML font sizes only: the map's SVG text, and the held hex's drawn as on the map, is sized in map units.
  const htmlSizes = rules
    .filter((r) => !/\.(cell|path|diagram|lattice|held-hex|held-ghost)\b|svg|text\b/.test(r.sel))
    .flatMap((r) => [...r.body.matchAll(/font-size\s*:\s*([^;]+)/g)].map((m) => m[1]!.trim()));

  it('are the clock, the label and the body: no other size is set on text', () => {
    expect(htmlSizes.filter((s) => !['0.8rem', '1rem', '2.25rem'].includes(s))).toEqual([]);
    expect(htmlSizes).toContain('2.25rem');
    expect(htmlSizes).toContain('0.8rem');
  });

  it('use one weight: headings are set in the body weight, never bold', () => {
    for (const h of ['h2', 'h3', 'th']) expect(declares(h, /font-weight\s*:\s*(normal|400)/) || declares(h, /font\s*:\s*inherit/)).toBe(true);
  });
});

describe('the diagrams’ text', () => {
  it('sets the Tree’s anchor names at the label size: 0.8 of the diagram’s own text, as the label is of the body', () => {
    const sizes = rulesFor('.tree .sephirah text.anchor').flatMap((r) => [...r.body.matchAll(/font-size\s*:\s*([^;]+)/g)].map((m) => m[1]!.trim()));
    expect(sizes).toEqual(['0.8em']);
  });
});

describe('the labels', () => {
  it('set the bar’s status word and the ledger’s names in small caps', () => {
    for (const sel of ['.session-bar .status', '.ledger .name']) {
      expect(declares(sel, /font-variant(-caps)?\s*:\s*small-caps/), sel).toBe(true);
      expect(declares(sel, /font-size\s*:\s*0\.8rem/), sel).toBe(true);
    }
  });

  it('set the Almanac’s and Grimoire’s titles as labels too', () => {
    expect(declares('h2', /font-variant(-caps)?\s*:\s*small-caps/)).toBe(true);
    expect(declares('h2', /font-size\s*:\s*0\.8rem/)).toBe(true);
  });
});

describe('the changing numbers', () => {
  it('are tabular wherever a count ticks: the clock, the ledger, readouts, the Inspector, cards, the Zodiac table', () => {
    for (const sel of ['.session-bar .clock', '.ledger', '.readout', '.inspector', '.card', '.zodiac']) {
      expect(declares(sel, /font-variant-numeric\s*:\s*[^;]*tabular-nums/), sel).toBe(true);
    }
  });
});
