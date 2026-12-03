import { describe, expect, it } from 'vitest';
import { entryFor } from './Grimoire';
import { inspect } from './Inspector';
import { CATALOGUE, hiveRates, initialState, keyOf, type CellKey, type GameState, type Hex, type Variety } from '../engine/engine';

const X: Hex = { q: 2, r: -1 };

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

const lines = (v: Variety) => {
  const s = layout({ [keyOf(X)]: v, '1,0': 'Sol' });
  return inspect(X, s, hiveRates(s));
};

describe('Marduk and Tzedek in the UI', () => {
  it('reads Marduk’s reach and factor in one Inspector line', () => {
    const [first, effect] = lines('Marduk');
    expect(first).toBe('♃ Marduk · Sulphur · tints 🜂');
    expect(effect).toBe('Each route within two cells of him: qi ×1.5');
  });

  it('reads Tzedek’s widening in one Inspector line', () => {
    const [first, effect] = lines('Tzedek');
    expect(first).toBe('♃ Tzedek · Sulphur · tints 🜁');
    expect(effect).toBe('Beside a meeting: the qi leaving him and his neighbours is 🜀 Spirit');
  });

  it('has a Grimoire entry for each that names its level in Rubedo, its rule and the shared allowance', () => {
    const marduk = entryFor('Marduk');
    expect(marduk.title).toBe('♃ Marduk');
    for (const part of ['Marduk is the second ♃ variety, granted at ♃ level 3 in Rubedo.', 'two cells', 'Fire', 'Zeus and Marduk share the ♃ allowance']) expect(marduk.body).toContain(part);
    const tzedek = entryFor('Tzedek');
    expect(tzedek.title).toBe('♃ Tzedek');
    for (const part of ['Tzedek is the third ♃ variety, granted at ♃ level 7 in Rubedo.', 'carries Spirit', 'meeting', 'Stone', 'Air', 'Zeus, Marduk and Tzedek share the ♃ allowance']) expect(tzedek.body).toContain(part);
  });
});
