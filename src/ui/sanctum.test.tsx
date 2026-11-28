import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type PanelTab } from './App';
import { apply, initialState, type GameState } from '../engine/engine';
import { besideSanctum, conquerSanctum } from '../engine/sanctum.test-helper';

const noop = () => {};
const html = (s: GameState, tab: PanelTab = 'glyphs') =>
  render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} tab={signal(tab)} />);

/** The Planets tab's rows, as text. */
const panel = (s: GameState): string[] =>
  [...html(s, 'planets').matchAll(/<li class="readout level">([^<]*)<\/li>/g)].map((m) => m[1]!);

describe('unsealing in the UI', () => {
  it('shows · ☿ unsealed in the summary of the session that conquered the sanctum', () => {
    // conquerSanctum ends the session; its report is still shown in tending.
    expect(html(conquerSanctum('Mercury'))).toMatch(/☉ \+\d+ min · ☿ unsealed</);
    expect(html(conquerSanctum('Mercury'))).not.toContain('Qliphah conquered');
  });

  it('shows · ♀ unsealed for ♀', () => {
    expect(html(conquerSanctum('Venus'))).toMatch(/ · ♀ unsealed</);
  });

  it('puts Hermes in the allowance readout once ☿ is unsealed', () => {
    expect(html(besideSanctum('Mercury'))).not.toContain('Hermes');
    expect(html(conquerSanctum('Mercury'))).toContain('☿ Hermes · 1 left');
  });

  it('shows no planet panel before any planet is unsealed', () => {
    expect(panel(besideSanctum('Mercury'))).toEqual([]);
    expect(html(initialState())).not.toContain('aria-label="Planets"');
  });

  it('shows one row per unsealed planet in Tree order, with level and progress', () => {
    const both = conquerSanctum('Venus', conquerSanctum('Mercury'));
    const rows = panel(apply(both, { type: 'dismiss', at: 0 }));
    expect(rows).toHaveLength(4);
    expect(rows.map((r) => r.slice(0, 2).trim())).toEqual(['☉', '♀', '☿', '☽']);
    expect(rows[2]).toBe('☿ Mercury · Lv 0 ▕░░░░░░░░░▏ 0.0h / 0.5h');
    expect(rows[3]).toBe('☽ Moon · Lv 0 ▕░░░░░░░░░▏ 0.0h / 0.5h');
  });
});
