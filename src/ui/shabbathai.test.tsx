import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { entryFor } from './Grimoire';
import { inspect } from './Inspector';
import { CATALOGUE, hiveRates, initialState, keyOf, type CellKey, type GameState, type Hex, type Variety } from '../engine/engine';

/** Ring 2: S and B lie beside X along the ring, A inward of X. */
const S: Hex = { q: 2, r: -2 };
const X: Hex = { q: 2, r: -1 };
const B: Hex = { q: 2, r: 0 };
const A: Hex = { q: 1, r: 0 };

/** The first hive with `glyphs` on opened cells, by editing the public state. */
function layout(glyphs: Partial<Record<CellKey, Variety>>): GameState {
  const s = initialState();
  const cells = { ...s.hive.cells };
  for (const k of Object.keys(glyphs)) cells[k] = { kind: 'open' };
  const contents = Object.fromEntries(
    Object.entries(glyphs).map(([k, v]) => [k, { kind: 'glyph', planet: CATALOGUE[v!].planet, variety: v! }]),
  ) as GameState['hive']['contents'];
  return { ...s, hive: { ...s.hive, cells, contents } };
}

const turned = () => layout({ [keyOf(S)]: 'Sol', [keyOf(X)]: 'Shabbathai', [keyOf(B)]: 'Hermes', [keyOf(A)]: 'Hermes' });
const html = (s: GameState) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
/** The markup of the map cell at `c`. */
const cellMarkup = (h: string, c: Hex) => h.match(new RegExp(`<g[^>]*data-cell="${keyOf(c)}"[^>]*>(.*?)</g>`))![1]!;

describe('Shabbathai in the UI', () => {
  it('reads its restriction and crystal in one Inspector line', () => {
    const s = turned();
    const lines = inspect(X, s, hiveRates(s));
    expect(lines[0]).toBe('♄ Shabbathai · Salt · tints 🜁');
    expect(lines[1]).toBe('Open only along its ring; leaves a crystal where its qi passes');
  });

  it('draws its closed sides on the four edges it shares with other rings', () => {
    const h = html(turned());
    expect(cellMarkup(h, X).match(/class="closed"/g)).toHaveLength(4);
    expect(cellMarkup(h, B)).not.toContain('closed');
  });

  it('has a Grimoire entry that names ♄ level 3, its restriction and its crystals', () => {
    const { title, body } = entryFor('Shabbathai');
    expect(title).toBe('♄ Shabbathai');
    for (const part of ['Shabbathai is the second ♄ variety, granted at ♄ level 3 in Citrinitas.', 'along its ring', 'crystal', 'Air', 'Kronos and Shabbathai share the ♄ allowance']) expect(body).toContain(part);
  });
});
