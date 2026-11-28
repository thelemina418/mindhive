import { describe, expect, it } from 'vitest';
import { textPresentation } from './glyph';

const VS15 = '︎';

describe('textPresentation, the one place signs are asked for as line glyphs', () => {
  it('follows every zodiac sign with U+FE0E, so no system draws a colour-emoji disc', () => {
    expect(textPresentation('♈')).toBe(`♈${VS15}`);
    expect(textPresentation('♌ Leo · 3 · 879')).toBe(`♌${VS15} Leo · 3 · 879`);
    expect(textPresentation('♈♓')).toBe(`♈${VS15}♓${VS15}`);
  });

  it('leaves planets, elements and plain text alone', () => {
    expect(textPresentation('☉ Sol · ☽ · ♄ · 🜂 Fire honey +5%')).toBe('☉ Sol · ☽ · ♄ · 🜂 Fire honey +5%');
  });

  it('never doubles the selector on text already asked for as text', () => {
    expect(textPresentation(textPresentation('♍ II · ☿'))).toBe(`♍${VS15} II · ☿`);
  });
});
