/** Saves across spec 13's bivouac (#110): the v24 → v25 migration, and the bivouac saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import { apply, initialState, reveal, type GameState } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 24 wrote it: with no bivouac. */
const v24 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.bivouac;
  return JSON.stringify({ ...blob, version: 24 });
};

describe('the bivouac in a save', () => {
  it('is in version 25, the version written', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(played);
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
  });

  it('loads a version-24 save outside the bivouac, and nothing else changed', () => {
    expect(load(v24(played))).toEqual(played);
    expect(load(v24(initialState()))!.bivouac).toBe(false);
  });

  it('returns to the bivouac on a reload in it', () => {
    const swarmed = apply(reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'] }), { type: 'swarm', at: 0 });
    expect(swarmed.bivouac).toBe(true);
    const storage = fakeStorage();
    createSaveStore(storage).save(swarmed);
    expect(createSaveStore(storage).load()).toEqual(swarmed);
  });

  it('refuses a save whose bivouac is not a boolean', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(initialState()));
    for (const bivouac of ['yes', 1, null]) {
      expect(load(JSON.stringify({ ...blob, state: { ...blob.state, bivouac } }))).toBeNull();
    }
  });
});
