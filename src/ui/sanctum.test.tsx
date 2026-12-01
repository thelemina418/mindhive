import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type PanelTab } from './App';
import { apply, initialState, type GameState } from '../engine/engine';
import { besideSanctum, conquerSanctum } from '../engine/sanctum.test-helper';
import { cssRules } from './css.test-helper';

const noop = () => {};
const html = (s: GameState, tab: PanelTab = 'zodiac') =>
  render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} tab={signal(tab)} />);

/** The planet row's planets, as their names read. */
const row = (s: GameState): string[] => [...html(s).matchAll(/data-planet="\w+" aria-label="([^"]*)"/g)].map((m) => m[1]!);

describe('unsealing in the UI', () => {
  it('shows · ☿ unsealed in the summary of the session that conquered the sanctum', () => {
    // conquerSanctum ends the session; its report is still shown in tending.
    expect(html(conquerSanctum('Mercury'))).toMatch(/☉ \+\d+ min · ☿ unsealed</);
    expect(html(conquerSanctum('Mercury'))).not.toContain('Qliphah conquered');
  });

  it('shows · ♀ unsealed for ♀', () => {
    expect(html(conquerSanctum('Venus'))).toMatch(/ · ♀ unsealed</);
  });

  it('unseals ☿ in the planet row once its sanctum falls, its one glyph to place', () => {
    expect(row(besideSanctum('Mercury'))).toContain('☿ Mercury · sealed');
    expect(row(conquerSanctum('Mercury'))).toContain('☿ Mercury · 1 left');
  });

  it('keeps every planet in the row, sealed or not, in its order', () => {
    const both = apply(conquerSanctum('Venus', conquerSanctum('Mercury')), { type: 'dismiss', at: 0 });
    expect(row(initialState())).toEqual(['☽ Moon · 1 left', '☿ Mercury · sealed', '♀ Venus · sealed', '☉ Sun · 1 left', '♂ Mars · sealed', '♃ Jupiter · sealed', '♄ Saturn · sealed']);
    expect(row(both).slice(0, 3)).toEqual(['☽ Moon · 1 left', '☿ Mercury · 1 left', '♀ Venus · 1 left']);
  });
});

/** The opacity declared by the rule for exactly `sel`, or undefined. */
const opacityOf = (sel: string): number | undefined => {
  const m = cssRules()
    .find((r) => r.sel === sel)
    ?.body.match(/(?:^|[;\s])opacity\s*:\s*([\d.]+)/);
  return m ? Number(m[1]) : undefined;
};

describe('a sanctum on the map (#93)', () => {
  it('draws its planet’s glyph at full opacity: neither it nor the qliphah’s group is dimmed', () => {
    const h = html(initialState());
    // The first hive holds the ☿ sanctum at (-1,2).
    expect(h.match(/<g[^>]*data-cell="-1,2"[\s\S]*?<\/g>/)![0]).toMatch(/<text[^>]*class="sanctum"[^>]*>☿<\/text>/);
    for (const sel of ['.cell', '.cell.qliphah']) expect(opacityOf(sel) ?? 1, sel).toBe(1);
    expect(opacityOf('.cell.qliphah .sanctum') ?? 1).toBe(1);
  });

  it('still dims the qliphah’s other marks, sparing the sanctum’s glyph', () => {
    const dim = cssRules().find((r) => /^\.cell\.qliphah > :not\(/.test(r.sel))!;
    expect(dim.sel).toMatch(/\.sanctum/);
    expect(Number(dim.body.match(/opacity\s*:\s*([\d.]+)/)![1])).toBeLessThan(1);
  });

  it('keeps the sealed planet dim in the planet row', () => {
    expect(opacityOf('.planet-row button.sealed')).toBeLessThan(1);
  });
});
