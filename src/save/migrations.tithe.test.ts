/** Saves across spec 12's tithe (#99): the v23 → v24 migration, and the setting saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import { initialState, type GameState } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 23 wrote it: with no tithe. */
const v23 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.tithe;
  return JSON.stringify({ ...blob, version: 23 });
};

describe('the tithe in a save', () => {
  it('is in every version written since 24', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(played);
    expect(JSON.parse(storage.data.get(KEY)!).version).toBeGreaterThanOrEqual(24);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(24);
  });

  it('loads a version-23 save as Light, and nothing else changed', () => {
    expect(load(v23({ ...played, tithe: 'Heavy' }))).toEqual(played);
    expect(load(v23(initialState()))!.tithe).toBe('Light');
  });

  it('round-trips each tithe', () => {
    for (const tithe of ['Light', 'Even', 'Heavy'] as const) {
      const storage = fakeStorage();
      createSaveStore(storage).save({ ...initialState(), tithe });
      expect(createSaveStore(storage).load()!.tithe).toBe(tithe);
    }
  });

  it('refuses a save whose tithe is not one of the three', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(initialState()));
    for (const tithe of ['Medium', 0.5, null]) {
      expect(load(JSON.stringify({ ...blob, state: { ...blob.state, tithe } }))).toBeNull();
    }
  });
});
