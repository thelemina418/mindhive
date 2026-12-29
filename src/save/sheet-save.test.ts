import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { begunAgainUnsheeted, fakeStorage, KEY } from './store.test-helper';

/** `state` as version 21 saved it: with no sheet. */
const v21 = (state: GameState): string => {
  const { sheet: _, ...rest } = state;
  return JSON.stringify({ format: 'hive', version: 21, revision: 1, savedAt: 0, state: encode(rest as GameState) });
};

describe('version 22 of the save: the sheet (ADR 0024)', () => {
  it('gives an older save the system’s sheet, its attempt begun again by version 37', () => {
    const state = saved(50);
    const loaded = createSaveStore(fakeStorage({ [KEY]: v21(state) })).load()!;
    expect(loaded.sheet).toBe('system');
    expect(loaded).toEqual(begunAgainUnsheeted(state));
  });

  it('keeps the sheet chosen across a save and a load', () => {
    const s = saved(50);
    for (const sheet of ['light', 'dark', 'system'] as const) {
      const chosen = acted(s, { type: 'setSheet', sheet, at: s.clock! });
      const store = createSaveStore(fakeStorage());
      expect(store.importText(store.exportText(chosen)).ok).toBe(true);
      expect(store.load()!.sheet).toBe(sheet);
    }
  });

  it('refuses a save whose sheet is none of the three', () => {
    const text = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...saved(50), sheet: 'sepia' } as unknown as GameState) });
    expect(createSaveStore(fakeStorage()).importText(text).ok).toBe(false);
  });
});
