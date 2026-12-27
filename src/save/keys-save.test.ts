import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import type { GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

const text = (state: unknown, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });

describe('version 45 of the save: the hive screen’s single keys (spec 02, Keys; #524)', () => {
  it('gives an older save the keys, and leaves all the rest as it was', () => {
    const { keys: _, ...v44 } = saved(50);
    expect(createSaveStore(fakeStorage({ [KEY]: text(v44, 44) })).load()).toEqual(saved(50));
  });

  it('keeps them off across a save and a load', () => {
    const s = saved(50);
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(acted(s, { type: 'setKeys', on: false, at: s.clock! }))).ok).toBe(true);
    expect(store.load()!.keys).toBe(false);
  });

  it('refuses a save whose setting is neither', () => {
    expect(createSaveStore(fakeStorage()).importText(text({ ...saved(50), keys: 'some' }, SAVE_VERSION)).ok).toBe(false);
  });
});
