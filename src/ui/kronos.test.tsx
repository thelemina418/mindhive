import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { cssRules } from './css.test-helper';
import { CATALOGUE, hiveRates, initialState, keyOf, type CellKey, type GameState, type Hex, type Variety } from '../engine/engine';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };

/** The first hive with `glyphs` on opened cells and crystals on `crystals`, by editing the public state. */
function layout(glyphs: Partial<Record<CellKey, Variety>>, crystals: Hex[] = []): GameState {
  const s = initialState();
  const cells = { ...s.hive.cells };
  for (const k of Object.keys(glyphs)) cells[k] = { kind: 'open' };
  const contents = Object.fromEntries(
    Object.entries(glyphs).map(([k, v]) => [k, { kind: 'glyph', planet: CATALOGUE[v!].planet, variety: v! }]),
  ) as GameState['hive']['contents'];
  return { ...s, hive: { ...s.hive, cells, contents, crystals: crystals.map(keyOf) } };
}

const html = (s: GameState) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
/** The markup of the map cell at `c`. */
const cellMarkup = (h: string, c: Hex) => h.match(new RegExp(`<g[^>]*data-cell="${keyOf(c)}"[^>]*>(.*?)</g>`))![1]!;

describe('Kronos in the UI', () => {
  it('reads its restriction and crystal in one Inspector line', () => {
    const s = layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Kronos' });
    const lines = inspect(A, s, hiveRates(s));
    expect(lines[0]).toBe('♄ Kronos · Salt · tints 🜃');
    expect(lines[1]).toBe('Closed on two sides; leaves a crystal where its qi passes');
  });

  it('draws its two closed sides on the glyph, and none on other glyphs', () => {
    const h = html(layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Kronos' }));
    expect(cellMarkup(h, A).match(/class="closed"/g)).toHaveLength(2);
    expect(cellMarkup(h, B)).not.toContain('closed');
  });
});

describe('a crystal in the UI', () => {
  it('adds its line to the Inspector of a glyph on it, and of the empty cell it marks', () => {
    const line = 'Crystal · ×1.5 on each route through it';
    const s = layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes' }, [A, B]);
    expect(inspect(A, s, hiveRates(s))).toContain(line);
    const empty = layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes' }, [{ q: -1, r: 0 }]);
    const open = { ...empty, hive: { ...empty.hive, cells: { ...empty.hive.cells, '-1,0': { kind: 'open' as const } } } };
    expect(inspect({ q: -1, r: 0 }, open, hiveRates(open))).toEqual(['Open cell · empty', line]);
    expect(inspect(A, layout({ [keyOf(A)]: 'Hermes' }), hiveRates(layout({ [keyOf(A)]: 'Hermes' })))).not.toContain(line);
  });

  it('keeps a glyph’s Inspector to five lines', () => {
    const s = layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes' }, [B]);
    expect(inspect(B, s, hiveRates(s)).length).toBeLessThanOrEqual(5);
  });

  it('is marked on its cell, and on no other', () => {
    const h = html(layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes' }, [A]));
    expect(cellMarkup(h, A)).toContain('class="crystal"');
    expect(cellMarkup(h, B)).not.toContain('crystal');
  });

  it('and the closed sides are drawn as gold strokes, never a fill or a hue', () => {
    for (const sel of ['.cell .crystal', '.cell .closed']) {
      const body = cssRules().find((r) => r.sel === sel)?.body;
      expect(body, sel).toMatch(/stroke\s*:\s*var\(--gold\)/);
      expect(body, sel).toMatch(/fill\s*:\s*none/);
    }
  });
});
