/**
 * The side hues told apart at mote size (spec 02, Design files; #307): the
 * hive's honey and every shell's own hue (`sigils.ts`), each against the
 * ground, the gold line and the honey, by CIEDE2000 colour difference. A mote
 * is a bee's mark or a tooth a few pixels across, where hue differences
 * shrink, so the floors are set well above a just-noticeable difference.
 * Only one shell is ever on the map, so the shells' hues are not judged
 * against each other.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHELLS } from '../engine/engine';
import { deltaE } from './colour.test-helper';
import { GROUND, LOOKS, lookOf } from './sigils';

const css = readFileSync(join(import.meta.dirname, 'style.css'), 'utf8');
const design = readFileSync(join(import.meta.dirname, '../../DESIGN.md'), 'utf8');

/** The custom properties `:root` in style.css declares, by name. */
const root = (): Map<string, string> => {
  const block = css.match(/:root\s*\{([^}]*)\}/)![1]!;
  return new Map([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim().toLowerCase()]));
};

/** A colour token's `#rrggbb` value as `:root` declares it. */
const token = (name: string): string => {
  const value = root().get(name);
  expect(value, name).toMatch(/^#[0-9a-f]{6}$/);
  return value!;
};

describe('the side hues on the map (spec 02; #307)', () => {
  it('the honey stands well off the ground (ΔE00 ≥ 40) and off the gold line (ΔE00 ≥ 15)', () => {
    expect(deltaE(token('hive'), token('ground'))).toBeGreaterThanOrEqual(40);
    expect(deltaE(token('hive'), token('gold'))).toBeGreaterThanOrEqual(15);
  });

  it('every shell’s hue stands well off the ground (ΔE00 ≥ 40)', () => {
    for (const [id, look] of LOOKS) expect(deltaE(look.hue, token('ground')), id).toBeGreaterThanOrEqual(40);
  });

  it('every shell’s hue stands off the gold line (ΔE00 ≥ 15), so none reads as the chrome', () => {
    for (const [id, look] of LOOKS) expect(deltaE(look.hue, token('gold')), id).toBeGreaterThanOrEqual(15);
  });

  it('every shell’s hue is told apart from the honey at mote size (ΔE00 ≥ 15)', () => {
    for (const [id, look] of LOOKS) expect(deltaE(look.hue, token('hive')), id).toBeGreaterThanOrEqual(15);
  });

  it('gives every named shell its own look, and the numbered shells one', () => {
    expect(LOOKS.map(([id]) => id)).toEqual(['naamah', ...SHELLS.map((s) => s.id), 'numbered']);
    expect(lookOf({ id: 'naamah' })).toBe(LOOKS[0]![1]);
    expect(lookOf({ id: 'shell-12' })).toBe(LOOKS.at(-1)![1]);
    for (const [id, look] of LOOKS) expect(look.sigil.length, id).toBeGreaterThan(0);
  });

  it('tells Naamah’s hue from Lilith’s at mote size (ΔE00 ≥ 20): the first two shells a player meets, back to back (#305)', () => {
    expect(deltaE(lookOf({ id: 'naamah' }).hue, lookOf({ id: 'lilith' }).hue)).toBeGreaterThanOrEqual(20);
  });

  it('draws the bees and buildings brood-dark, well off the wax they stand on (ΔE00 ≥ 25)', () => {
    expect(deltaE(token('brood'), token('wax'))).toBeGreaterThanOrEqual(25);
  });

  it('style.css declares no colour token but the ground, the gold and the hive’s honey, wax and brood', () => {
    const colours = [...root()].filter(([, v]) => v.startsWith('#')).map(([k]) => k);
    expect(colours.sort()).toEqual(['brood', 'gold', 'ground', 'hive', 'wax']);
    expect(GROUND).toBe(token('ground'));
  });

  it('records each colour in DESIGN.md as style.css and sigils.ts draw it, and no other', () => {
    const block = design.match(/^colors:\n((?: {2}.+\n)+)/m)![1]!;
    const recorded = new Map([...block.matchAll(/^ {2}([\w-]+): "(#[0-9a-f]{6})"/gim)].map((m) => [m[1]!, m[2]!.toLowerCase()]));
    const drawn = new Map<string, string>([...['ground', 'gold', 'hive', 'wax', 'brood'].map((k) => [k, token(k)] as const), ...LOOKS.map(([id, look]) => [`shell-${id}`, look.hue] as const)]);
    expect([...recorded.keys()].sort()).toEqual([...drawn.keys()].sort());
    for (const [name, hex] of recorded) expect(hex, name).toBe(drawn.get(name));
  });

  it('states the Side Rule in DESIGN.md', () => {
    expect(design).toMatch(/^- The Side Rule\. Hue means side and nothing else\./m);
  });
});
