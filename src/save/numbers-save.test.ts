import { describe, expect, it } from 'vitest';
import { keepingFocus, initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';

const text = (state: object, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });

describe('version 59 of the save: how numbers are written (#613)', () => {
  it('gives an older save the letters, and leaves all else as it was', () => {
    const { numbers: _, ...v58 } = saved(50);
    const store = createSaveStore(fakeStorage());
    expect(store.importText(text(v58, 58)).ok).toBe(true);
    expect(store.load()).toEqual({ ...saved(50), numbers: 'letters' });
  });

  it('keeps the way chosen across a save and a load, and in a game started over', () => {
    const s = saved(50);
    const chosen = acted(s, { type: 'setNumbers', numbers: 'scientific', at: s.clock! });
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(chosen)).ok).toBe(true);
    expect(store.load()!.numbers).toBe('scientific');
    expect(keepingFocus(chosen, initialState()).numbers).toBe('scientific');
  });

  it('refuses a save with any other', () => {
    expect(createSaveStore(fakeStorage()).importText(text({ ...saved(50), numbers: 'roman' }, SAVE_VERSION)).ok).toBe(false);
  });
});
