import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { entryFor } from './Grimoire';
import { inspect } from './Inspector';
import { CATALOGUE, hiveRates, initialState, keyOf, type CellKey, type GameState, type Hex, type Variety } from '../engine/engine';

/** Ring 3, outward of X; ring 2, X an edge cell with two inward neighbours, B beside it; ring 1, A inward of both. */
const OUT: Hex = { q: 3, r: -2 };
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

const turned = () => layout({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: 'Kaiwan', [keyOf(B)]: 'Hermes', [keyOf(A)]: 'Hermes' });
const html = (s: GameState) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
/** The markup of the map cell at `c`. */
const cellMarkup = (h: string, c: Hex) => h.match(new RegExp(`<g[^>]*data-cell="${keyOf(c)}"[^>]*>(.*?)</g>`))![1]!;

describe('Kaiwan in the UI', () => {
  it('reads its restriction and crystal in one Inspector line', () => {
    const s = turned();
    const lines = inspect(X, s, hiveRates(s));
    expect(lines[0]).toBe('♄ Kaiwan · Salt · tints 🜃');
    expect(lines[1]).toBe('Closed toward the Heart; leaves a crystal where its qi passes');
  });

  it('draws its closed sides on the two edges it shares with the ring inward of it', () => {
    const h = html(turned());
    expect(cellMarkup(h, X).match(/class="closed"/g)).toHaveLength(2);
    expect(cellMarkup(h, B)).not.toContain('closed');
  });

  it('has a Grimoire entry that names ♄ level 7 in Rubedo, its restriction and its crystals', () => {
    const { title, body } = entryFor('Kaiwan');
    expect(title).toBe('♄ Kaiwan');
    for (const part of ['Kaiwan is the third ♄ variety, granted at ♄ level 7 in Rubedo.', 'toward the Heart', 'crystal', 'Earth', 'Kronos, Shabbathai and Kaiwan share the ♄ allowance']) expect(body).toContain(part);
  });
});
