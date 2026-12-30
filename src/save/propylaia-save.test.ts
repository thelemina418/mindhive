import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { initialState, type GameState } from '../engine/engine';
import { begunAgainUnsheeted, fakeStorage, KEY } from './store.test-helper';

/**
 * A game on Propylaia that has taken her heart twice and is attempting her
 * again, her Grimoire entry read: every field of a save that names her, the
 * bivouac's choice added as version 13 saved it (`v13`).
 * Spread over a fresh state, as no short play reaches it.
 */
const hers: GameState = (() => {
  const fresh = initialState(7);
  return {
    ...fresh,
    ladder: {
      shell: 'propylaia',
      defeats: [
        { shell: 'propylaia', vow: 0, credited: 3600 },
        { shell: 'propylaia', vow: 0, credited: 7200 },
      ],
      completions: [],
      reliquaries: {},
    },
  };
})();

/** The Grimoire's entries read then, hers by her old name, which version 65 forgets. */
const SEEN = ['Heart', 'Propylaia', 'Shell'];

/** `state` as version 13 saved it, in the bivouac with her chosen again: the threshold shell by her old id, and her Grimoire entry by her old name. Version 27 swarms it to her on load. */
const v13 = (state: GameState): string =>
  JSON.stringify({ format: 'hive', version: 13, revision: 1, savedAt: 0, state: { ...(encode(state) as object), grimoire: { ...state.grimoire, seen: SEEN }, bivouac: { shell: 'propylaia', vows: {} } } })
    .replaceAll('"propylaia"', '"naamah"')
    .replaceAll('"Propylaia"', '"Naamah"');

describe('version 14 of the save: the threshold renamed Propylaia (ADR 0020)', () => {
  it('opens a save that names her by her old id, on Propylaia', () => {
    expect(v13(hers)).toContain('"naamah"');
    expect(createSaveStore(fakeStorage({ [KEY]: v13(hers) })).load()).toEqual({ ...begunAgainUnsheeted(hers), told: ['propylaia-after'] });
  });

  it('imports one the same way', () => {
    expect(createSaveStore(fakeStorage()).importText(v13(hers))).toEqual({ ok: true, state: { ...begunAgainUnsheeted(hers), told: ['propylaia-after'] } });
  });

  it('writes the new id, at the version now', () => {
    const text = createSaveStore(fakeStorage()).exportText(hers);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(text).not.toMatch(/naamah/i);
  });
});
