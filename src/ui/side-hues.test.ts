/**
 * The two side hues told apart at mote size (spec 02, Design files): `hive`
 * and `shell`, each against the ground, the gold line and each other, by
 * CIEDE2000 colour difference. A mote is a bee's dot a few pixels across,
 * where hue differences shrink, so the floors are set well above a
 * just-noticeable difference. It replaces the game as built's check of its
 * six hues.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deltaE } from './colour.test-helper';

const SIDES = ['hive', 'shell'] as const;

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

describe('the side hues on the map (spec 02)', () => {
  it('each stands well off the ground (ΔE00 ≥ 40)', () => {
    for (const s of SIDES) expect(deltaE(token(s), token('ground')), s).toBeGreaterThanOrEqual(40);
  });

  it('each stands off the gold line (ΔE00 ≥ 15), so no bee or hold mark reads as the grid', () => {
    for (const s of SIDES) expect(deltaE(token(s), token('gold')), s).toBeGreaterThanOrEqual(15);
  });

  it('the two sides are told apart at mote size (ΔE00 ≥ 15)', () => {
    expect(deltaE(token('hive'), token('shell'))).toBeGreaterThanOrEqual(15);
  });

  it('style.css declares no colour token but the ground, the gold and the two sides', () => {
    const colours = [...root()].filter(([, v]) => v.startsWith('#')).map(([k]) => k);
    expect(colours.sort()).toEqual(['gold', 'ground', 'hive', 'shell']);
  });

  it('records each colour in DESIGN.md as style.css draws it, and no other', () => {
    const block = design.match(/^colors:\n((?: {2}.+\n)+)/m)![1]!;
    const recorded = new Map([...block.matchAll(/^ {2}([\w-]+): "(#[0-9a-f]{6})"/gim)].map((m) => [m[1]!, m[2]!.toLowerCase()]));
    expect([...recorded.keys()].sort()).toEqual(['gold', 'ground', 'hive', 'shell']);
    for (const [name, hex] of recorded) expect(hex, name).toBe(token(name));
  });

  it('states the Side Rule in DESIGN.md', () => {
    expect(design).toMatch(/^- The Side Rule\. Hue means side and nothing else\./m);
  });
});
