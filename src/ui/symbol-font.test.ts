/** The bundled symbol faces (spec 09, The map): every planet, sign and element glyph is a line glyph, offline. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLANET_SYMBOL, SIGNS } from '../engine/engine';
import { ELEMENT_SYMBOL } from './format';
import { allCss } from './css.test-helper';

const css = allCss().replace(/\/\*[\s\S]*?\*\//g, '');
/** The symbol faces; the text face, EB Garamond, is type.test.ts's. */
const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => ({
  family: body!.match(/font-family\s*:\s*'([^']+)'/)?.[1],
  url: body!.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/)?.[1],
  ranges: (body!.match(/unicode-range\s*:\s*([^;]+)/)?.[1] ?? '').split(',').map((r) => {
    const [lo, hi = lo] = r.trim().replace(/^U\+/i, '').split('-');
    return [parseInt(lo!, 16), parseInt(hi!, 16)] as const;
  }),
})).filter((f) => f.family !== 'EB Garamond');

const covers = (ch: string) => faces.some((f) => f.ranges.some(([lo, hi]) => ch.codePointAt(0)! >= lo && ch.codePointAt(0)! <= hi));

describe('the symbol faces', () => {
  it('are Noto Sans Symbols and Noto Sans Symbols 2, loaded from files in the repo, never from the network', () => {
    expect(faces.map((f) => f.family).sort()).toEqual(['Noto Sans Symbols', 'Noto Sans Symbols 2']);
    for (const { url } of faces) {
      expect(url).toMatch(/^\.\/fonts\/[\w-]+\.woff2$/);
      expect(existsSync(join(import.meta.dirname, url!))).toBe(true);
    }
  });

  it('ship with their licence, the SIL Open Font License', () => {
    expect(readFileSync(join(import.meta.dirname, 'fonts', 'OFL.txt'), 'utf8')).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });

  it('cover every planet, sign and element glyph', () => {
    const glyphs = [...Object.values(PLANET_SYMBOL), ...SIGNS.map((s) => s.symbol), ...Object.values(ELEMENT_SYMBOL), '◇'];
    expect(glyphs.filter((g) => !covers(g))).toEqual([]);
  });

  it('cover no letters, so the text face still sets every word', () => {
    expect(['A', 'a', '0', '·', 'é'].filter(covers)).toEqual([]);
  });

  it('come first in the page’s font stack, before the serif', () => {
    const body = css.match(/(?:^|\})\s*body\s*\{([^}]*)\}/)![1]!;
    expect(body).toMatch(/font-family\s*:\s*'Noto Sans Symbols',\s*'Noto Sans Symbols 2',/);
  });
});
