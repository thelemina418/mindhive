import { describe, expect, it } from 'vitest';
import type { GameState } from '../engine/engine';
import { saved } from '../engine/saved.test-helper';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';

const text = (state: object, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });
const held = { ...saved(50), queen: { ...saved(50).queen, Venus: 3, Sun: 2 } };

describe('version 67 of the save: the Queen power over a new hive’s honey', () => {
  it('gives an older save none of it, every power it holds kept', () => {
    const { stores: _, ...queen } = held.queen;
    const store = createSaveStore(fakeStorage());
    expect(store.importText(text({ ...held, queen }, 66)).ok).toBe(true);
    expect(store.load()).toEqual({ ...held, queen: { ...queen, stores: 0 } });
  });

  it('keeps its level across a save and a load', () => {
    const s = { ...held, queen: { ...held.queen, stores: 2 } };
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(s)).ok).toBe(true);
    expect(store.load()!.queen).toEqual(s.queen);
  });

  it.each([1.5, -1, 'two', undefined])('refuses a save whose level is %o', (stores) => {
    expect(createSaveStore(fakeStorage()).importText(text({ ...held, queen: { ...held.queen, stores } }, SAVE_VERSION)).ok).toBe(false);
  });
});
