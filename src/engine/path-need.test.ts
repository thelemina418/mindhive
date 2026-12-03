import { describe, expect, it } from 'vitest';
import { initialState, pathNeed, PATHS, type Hive, type Planet } from './engine';

/** The opening hive with a glyph of each planet in `glyphs` on its cell, whatever the allowance. */
function withGlyphs(glyphs: Record<string, Planet>): Hive {
  const hive = initialState().hive;
  const cells = { ...hive.cells, ...Object.fromEntries(Object.keys(glyphs).map((k) => [k, { kind: 'open' } as const])) };
  const contents = {
    ...hive.contents,
    ...Object.fromEntries(Object.entries(glyphs).map(([k, planet]) => [k, { kind: 'glyph', planet, variety: 'Sol' } as const])),
  };
  return { ...hive, cells, contents };
}

describe('pathNeed: what would light an unlit path (spec 15)', () => {
  it('asks Aleph, between two anchors, for Conduits from the first to the second', () => {
    expect(pathNeed(withGlyphs({}), PATHS.Aleph.ends)).toEqual({ kind: 'conduits', from: 'Kether', to: 'Chokmah' });
  });

  it('asks a path from an anchor for a glyph of its planet standing where it touches the anchor', () => {
    expect(PATHS.Beth.ends).toEqual(['Kether', 'Saturn']);
    expect(pathNeed(withGlyphs({}), PATHS.Beth.ends)).toEqual({ kind: 'glyphAtAnchor', planet: 'Saturn', anchor: 'Kether', contact: 'beside', anchorFirst: true });
    expect(pathNeed(withGlyphs({}), PATHS.Daleth.ends)).toEqual({ kind: 'glyphAtAnchor', planet: 'Saturn', anchor: 'Chokmah', contact: 'onOrBeside', anchorFirst: true });
  });

  it('asks a path to an anchor the same, the anchor second', () => {
    expect(PATHS.Tav.ends).toEqual(['Moon', 'Malkuth']);
    expect(pathNeed(withGlyphs({ '1,0': 'Moon' }), PATHS.Tav.ends)).toEqual({ kind: 'glyphAtAnchor', planet: 'Moon', anchor: 'Malkuth', contact: 'on', anchorFirst: false });
  });

  describe('between two planets', () => {
    const samekh = PATHS.Samekh.ends;

    it('asks for the two to touch when both are placed apart', () => {
      expect(pathNeed(withGlyphs({ '1,0': 'Sun', '-1,0': 'Moon' }), samekh)).toEqual({ kind: 'touch', a: 'Sun', b: 'Moon' });
    });

    it('names the missing end and the one placed, whichever end is missing', () => {
      expect(pathNeed(withGlyphs({ '1,0': 'Sun' }), samekh)).toEqual({ kind: 'glyphTouching', missing: 'Moon', placed: 'Sun' });
      expect(pathNeed(withGlyphs({ '1,0': 'Moon' }), samekh)).toEqual({ kind: 'glyphTouching', missing: 'Sun', placed: 'Moon' });
    });

    it('asks for both glyphs when neither is placed, in the order of the ends', () => {
      expect(pathNeed(withGlyphs({}), samekh)).toEqual({ kind: 'glyphs', a: 'Sun', b: 'Moon' });
    });
  });
});
