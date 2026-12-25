/**
 * The side hues (ADR 0024, Hue means side; #366): the hive is warm, its honey
 * and its paint; each shell is her own cold hue (`sigils.ts`), the same on
 * both sheets. By CIEDE2000 colour difference every shell's hue stands well
 * off the honey, the paint, the ink and the sheet's ground, on both sheets,
 * so a mark a few pixels across is still told apart. Only one shell is ever
 * on the map, so the shells' hues are not judged against each other, but for
 * the first two a player meets. `sheet.test.ts` holds the contrast floors.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHELLS } from '../engine/engine';
import { deltaE, lab, sheetTokens, type DrawnOn } from './colour.test-helper';
import { LOOKS, lookOf } from './sigils';

const css = readFileSync(join(import.meta.dirname, 'style.css'), 'utf8');
const design = readFileSync(join(import.meta.dirname, '../../DESIGN.md'), 'utf8');
const tokens = sheetTokens(css);
const SHEETS: readonly DrawnOn[] = ['light', 'dark'];
const token = (name: string, sheet: DrawnOn): string => tokens.get(name)![sheet];
/** The castes' fills off the map (#412): soldiers paint, workers honey, nurses salmon, builders umber, chandlers beeswax yellow. The melissae's is the Moon's own, the one cold among them (#482). */
const WARM_FILLS = ['paint', 'honey', 'nurse', 'builder', 'chandler'] as const;
const CASTE_FILLS = [...WARM_FILLS, 'planet-moon'] as const;

/** A colour's hue angle in CIELAB, in degrees: 0 red, 90 yellow, 180 green, 270 blue. */
const hueAngle = (hex: string): number => {
  const [, a, b] = lab(hex);
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
};

describe('the side hues (ADR 0024; #366)', () => {
  it('the hive’s two are warm: honey and paint, between red and yellow', () => {
    for (const sheet of SHEETS)
      for (const warm of ['honey', 'paint']) {
        expect(hueAngle(token(warm, sheet)), warm).toBeGreaterThan(20);
        expect(hueAngle(token(warm, sheet)), warm).toBeLessThan(100);
      }
  });

  it('the castes’ fills off the map but the melissae’s are the hive’s warm family (#412): salmon, umber and beeswax beside honey and paint, between red and yellow', () => {
    for (const sheet of SHEETS)
      for (const warm of WARM_FILLS) {
        expect(hueAngle(token(warm, sheet)), warm).toBeGreaterThan(20);
        expect(hueAngle(token(warm, sheet)), warm).toBeLessThan(100);
      }
  });

  it.each(SHEETS)('the six castes’ fills are told apart on the %s sheet (ΔE00 ≥ 20), and all but the melissae’s from every shell’s hue (ΔE00 ≥ 25)', (sheet) => {
    for (const a of CASTE_FILLS) {
      for (const b of CASTE_FILLS) if (a < b) expect(deltaE(token(a, sheet), token(b, sheet)), `${a} ${b}`).toBeGreaterThanOrEqual(20);
      // The Moon's may be near a shell's: it is the panel's alone, where no shell's hue is drawn.
      if (a !== 'planet-moon') for (const [id, look] of LOOKS) expect(deltaE(look.hue, token(a, sheet)), `${a} ${id}`).toBeGreaterThanOrEqual(25);
      for (const other of ['ground', 'ink']) expect(deltaE(token(a, sheet), token(other, sheet)), `${a} ${other}`).toBeGreaterThanOrEqual(20);
    }
  });

  it('every shell’s hue is cold: from green round through blue to violet, never between red and yellow', () => {
    for (const [id, look] of LOOKS) {
      expect(hueAngle(look.hue), id).toBeGreaterThan(140);
      expect(hueAngle(look.hue), id).toBeLessThan(345);
    }
  });

  it.each(SHEETS)('every shell’s hue stands well off the honey and the paint on the %s sheet (ΔE00 ≥ 30)', (sheet) => {
    for (const [id, look] of LOOKS) {
      expect(deltaE(look.hue, token('honey', sheet)), id).toBeGreaterThanOrEqual(30);
      expect(deltaE(look.hue, token('paint', sheet)), id).toBeGreaterThanOrEqual(30);
    }
  });

  it.each(SHEETS)('every shell’s hue stands off the %s sheet’s ground and its ink (ΔE00 ≥ 20), so none reads as the sheet', (sheet) => {
    for (const [id, look] of LOOKS) {
      expect(deltaE(look.hue, token('ground', sheet)), id).toBeGreaterThanOrEqual(20);
      expect(deltaE(look.hue, token('ink', sheet)), id).toBeGreaterThanOrEqual(20);
    }
  });

  it.each(SHEETS)('the honey and the paint are told apart, and from the %s sheet’s ground and ink (ΔE00 ≥ 20)', (sheet) => {
    expect(deltaE(token('honey', sheet), token('paint', sheet))).toBeGreaterThanOrEqual(20);
    for (const warm of ['honey', 'paint'])
      for (const other of ['ground', 'ink']) expect(deltaE(token(warm, sheet), token(other, sheet)), `${warm} ${other}`).toBeGreaterThanOrEqual(20);
  });

  it('gives every named shell her own hue and look, and the numbered shells one', () => {
    expect(LOOKS.map(([id]) => id)).toEqual([...SHELLS.map((s) => s.id), 'numbered']);
    expect(lookOf({ id: 'propylaia' })).toBe(LOOKS[0]![1]);
    expect(lookOf({ id: 'shell-12' })).toBe(LOOKS.at(-1)![1]);
    for (const [id, look] of LOOKS) expect(look.sigil.length, id).toBeGreaterThan(0);
    expect(new Set(LOOKS.map(([, look]) => look.hue)).size).toBe(LOOKS.length);
  });

  it('tells Propylaia’s hue from Lilith’s at the size of a bee’s mark (ΔE00 ≥ 20): the first two shells a player meets, back to back (#305)', () => {
    expect(deltaE(lookOf({ id: 'propylaia' }).hue, lookOf({ id: 'lilith' }).hue)).toBeGreaterThanOrEqual(20);
  });

  it('records each colour in DESIGN.md as style.css and sigils.ts draw it, and no other', () => {
    const block = design.match(/^colors:\n((?: {2}.+\n)+)/m)![1]!;
    const recorded = new Map([...block.matchAll(/^ {2}([\w-]+): "(#[0-9a-f]{6})"/gim)].map((m) => [m[1]!, m[2]!.toLowerCase()]));
    const drawn = new Map<string, string>(LOOKS.map(([id, look]) => [`shell-${id}`, look.hue] as const));
    // A token the same on both sheets is recorded once; one that differs, again as `<name>-dark`.
    for (const [name, { light, dark }] of tokens) {
      drawn.set(name, light);
      if (dark !== light) drawn.set(`${name}-dark`, dark);
    }
    expect([...recorded.keys()].sort()).toEqual([...drawn.keys()].sort());
    for (const [name, hex] of recorded) expect(hex, name).toBe(drawn.get(name));
  });
});
