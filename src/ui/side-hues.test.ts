/**
 * The side hues (ADR 0024, Hue means side; #366): the hive is warm, its honey
 * and its paint; each shell is its own cold hue (`sigils.ts`), the same on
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
/** The castes' fills off the map (#497): workers honey, and nurses, builders, soldiers, chandlers and melissae their planets' hues. */
const CASTE_FILLS = ['honey', 'planet-venus', 'planet-jupiter', 'planet-mars', 'planet-saturn', 'planet-moon'] as const;

/** A colour's hue angle in CIELAB, in degrees: 0 red, 90 yellow, 180 green, 270 blue. */
const hueAngle = (hex: string): number => {
  const [, a, b] = lab(hex);
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
};

describe('A flourish', () => {
  it('has the ink of a mark, though it is drawn in no cell', () => {
    const map = readFileSync(join(import.meta.dirname, 'map.css'), 'utf8');
    expect(map).toMatch(/\.map \.flourishes \{\s*--mark: var\(--on-honey\);/);
  });
});

describe('the side hues (ADR 0024; #366)', () => {
  it('the hive’s two are warm: honey and paint, between red and yellow', () => {
    for (const sheet of SHEETS)
      for (const warm of ['honey', 'paint']) {
        expect(hueAngle(token(warm, sheet)), warm).toBeGreaterThan(20);
        expect(hueAngle(token(warm, sheet)), warm).toBeLessThan(100);
      }
  });

  it('each Hero’s ground is warm too, told from the others’ and from every shell’s hue (#609)', () => {
    const grounds = ['hero-warrior', 'honey', 'hero-matriarch'];
    for (const hero of grounds) {
      const hex = token(hero, 'light');
      expect(hueAngle(hex), hero).toBeGreaterThan(20);
      expect(hueAngle(hex), hero).toBeLessThan(100);
      for (const other of grounds) if (other !== hero) expect(deltaE(hex, token(other, 'light')), `${hero} ${other}`).toBeGreaterThanOrEqual(20);
      for (const [id, look] of LOOKS) expect(deltaE(hex, look.hue), `${hero} ${id}`).toBeGreaterThanOrEqual(20);
    }
  });

  it('each caste’s planet keeps its own colour (#497): Venus green, Jupiter blue, Saturn indigo, Mars crimson, the Moon a pale blue silver', () => {
    for (const sheet of SHEETS)
      for (const [planet, from, to] of [['venus', 140, 170], ['jupiter', 260, 290], ['saturn', 290, 315], ['mars', 10, 35], ['moon', 275, 300]] as const) {
        expect(hueAngle(token(`planet-${planet}`, sheet)), planet).toBeGreaterThan(from);
        expect(hueAngle(token(`planet-${planet}`, sheet)), planet).toBeLessThan(to);
      }
  });

  it.each(SHEETS)('the six castes’ fills are told apart on the %s sheet, and from its ground and ink (ΔE00 ≥ 20)', (sheet) => {
    for (const a of CASTE_FILLS) {
      for (const b of CASTE_FILLS) if (a < b) expect(deltaE(token(a, sheet), token(b, sheet)), `${a} ${b}`).toBeGreaterThanOrEqual(20);
      for (const other of ['ground', 'ink']) expect(deltaE(token(a, sheet), token(other, sheet)), `${a} ${other}`).toBeGreaterThanOrEqual(20);
    }
  });

  // A planet's hue may be near a shell's (Jupiter's blue, Gamaliel's), so the two never share a place: the panel's rows and bars draw no shell's hue.
  it('no stylesheet of the panel’s rows and bars draws a shell’s hue, so a caste’s is never read as a side (#497)', () => {
    for (const file of ['panels.css', 'mark-rows.css', 'mark-ticks.css', 'training-queue.css', 'buildings.css', 'honey.css']) expect(readFileSync(join(import.meta.dirname, file), 'utf8'), file).not.toMatch(/var\(--shell\b/);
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

  it('gives every named shell its own hue and look, and the numbered shells one', () => {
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
