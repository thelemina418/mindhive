/** The decans on screen (spec 07, #208): found, not bought. Drawn on the map while lit, named in the Inspector of the cells forming them. */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected } from './App';
import { inspect } from './Inspector';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { html } from './map.test-helper';
import { centre } from './mapGeometry';
import { hiveRates, type Content, type GameState, type Hex } from '../engine/engine';
import { at, hiveOf, inArc, SOL } from '../engine/decan-shapes.test-helper';

const MARS: Content = { kind: 'glyph', planet: 'Mars', variety: 'Ares' };
/** Sol on (4,0) behind three ♂ in a line on r = 0: ♂ rules three line decans, ♈ I, ♌ III and ♑ II, so its one route runs ×4 through ♂. */
const lineOfMars = (arc: 'Albedo' | 'Citrinitas' = 'Citrinitas'): GameState =>
  inArc(hiveOf([[at(4, 0), SOL], [at(3, 0), MARS], [at(2, 0), MARS], [at(1, 0), MARS]]), arc);

describe('the Zodiac tab', () => {
  it('has no decan to buy, even with all 36 revealed', () => {
    const s = { ...lineOfMars(), revealedDecans: ['Aries I', 'Aries II'] } as GameState;
    const tree = App({ state: signal(s), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal<Inspected | null>(null), glance: signal(null), begin: signal(null) });
    expect(findAll(tree, (n) => n.type === 'button' && n.props['data-decan'] !== undefined)).toEqual([]);
  });
});

describe('a cell forming a lit decan, in the Inspector', () => {
  it('names the decans lit there and what its planet’s qi takes through them', () => {
    const s = lineOfMars();
    expect(inspect(at(2, 0), s, hiveRates(s))).toContain('Decans ♈ I · ♌ III · ♑ II lit · ♂ qi ×4 through here');
  });

  it('names none on a cell forming no shape, nor before Citrinitas, where none lights', () => {
    const s = lineOfMars();
    expect(inspect(at(4, 0), s, hiveRates(s)).join('\n')).not.toContain('Decans');
    const albedo = lineOfMars('Albedo');
    expect(inspect(at(2, 0), albedo, hiveRates(albedo)).join('\n')).not.toContain('Decans');
  });
});

/** The `<g class="decan">` groups the map draws, by their decan. */
const drawn = (h: string): Record<string, string> =>
  Object.fromEntries([...h.matchAll(/<g class="decan" data-decan="([^"]+)"[^>]*>(.*?)<\/g>/g)].map((m) => [m[1]!, m[2]!]));
const point = (c: Hex) => centre(c).map((n) => n.toFixed(2)).join(',');

describe('a lit decan on the map', () => {
  it('is drawn while lit, as a gold line through the centres of the cells forming its shape', () => {
    const decans = drawn(html(lineOfMars()));
    expect(Object.keys(decans)).toEqual(['Aries I', 'Leo III', 'Capricorn II']);
    const points = decans['Aries I']!.match(/points="([^"]+)"/)![1]!.split(' ').sort();
    expect(points).toEqual([at(1, 0), at(2, 0), at(3, 0)].map(point).sort());
  });

  it('closes a triangle and a ring, and leaves a line open', () => {
    const triangle = inArc(hiveOf([[at(2, 0), MARS], [at(1, 0), MARS], [at(2, -1), MARS]]), 'Citrinitas');
    const decans = drawn(html(triangle));
    // ♂ rules three triangle decans, ♊ II, ♏ I and ♓ III.
    expect(Object.keys(decans)).toEqual(['Gemini II', 'Scorpio I', 'Pisces III']);
    expect(decans['Gemini II']).toMatch(/^<polygon /);
    expect(drawn(html(lineOfMars()))['Aries I']).toMatch(/^<polyline /);
  });

  it('is not drawn before Citrinitas', () => {
    expect(drawn(html(lineOfMars('Albedo')))).toEqual({});
  });

  it('is gold line only, quieter than a cell, and lets the pointer through to the cells', () => {
    const rules = cssRules().filter((r) => /\.decan\b/.test(r.sel));
    expect(rules.length).toBeGreaterThan(0);
    const body = rules.map((r) => r.body).join(';');
    expect(body).toMatch(/stroke:\s*var\(--gold\)/);
    expect(body).toMatch(/fill:\s*none/);
    expect(body).toMatch(/pointer-events:\s*none/);
    expect(body).not.toMatch(/var\(--(fire|water|air|earth|spirit|qi|violet)/);
  });
});
