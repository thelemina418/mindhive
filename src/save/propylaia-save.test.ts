import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { initialState, type GameState } from '../engine/engine';
import { fakeStorage, KEY } from './store.test-helper';

/**
 * A game on Propylaia that has taken her heart twice and chosen her again in
 * the bivouac, her Grimoire entry read: every field of a save that names her.
 * Spread over a fresh state, as no short play reaches it.
 */
const hers: GameState = (() => {
  const fresh = initialState(7);
  return {
    ...fresh,
    ladder: {
      shell: 'propylaia',
      defeats: [
        { shell: 'propylaia', vows: [], credited: 3600 },
        { shell: 'propylaia', vows: [], credited: 7200 },
      ],
    },
    bivouac: { shell: 'propylaia', vows: [] },
    grimoire: { ...fresh.grimoire, seen: ['Heart', 'Propylaia', 'Shell'] },
  };
})();

/** `state` as version 13 saved it: the threshold shell by her old id, and her Grimoire entry by her old name. */
const v13 = (state: GameState): string =>
  JSON.stringify({ format: 'hive', version: 13, revision: 1, savedAt: 0, state: encode(state) })
    .replaceAll('"propylaia"', '"naamah"')
    .replaceAll('"Propylaia"', '"Naamah"');

describe('version 14 of the save: the threshold renamed Propylaia (ADR 0020)', () => {
  it('opens a save that names her by her old id as it was, on Propylaia', () => {
    expect(v13(hers)).toContain('"naamah"');
    expect(createSaveStore(fakeStorage({ [KEY]: v13(hers) })).load()).toEqual(hers);
  });

  it('imports one the same way', () => {
    expect(createSaveStore(fakeStorage()).importText(v13(hers))).toEqual({ ok: true, state: hers });
  });

  it('writes the new id, at the version now', () => {
    const text = createSaveStore(fakeStorage()).exportText(hers);
    expect(SAVE_VERSION).toBe(18);
    expect(JSON.parse(text).version).toBe(18);
    expect(text).not.toMatch(/naamah/i);
  });
});
