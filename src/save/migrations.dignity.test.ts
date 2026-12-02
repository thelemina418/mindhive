/** Saves across spec 14's Dignity (#118): the v27 → v28 migration. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { initialState, type GameState } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** A state exported, then put back as version 27 wrote it: with no Dignity. */
const v27 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.dignity;
  return JSON.stringify({ ...blob, version: 27 });
};

describe('Dignity in a save', () => {
  it('is written at version 28 or later', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(28);
  });

  it('loads a v27 save with no Dignity in its hive, its planet levels kept', () => {
    const s = load(v27({ ...initialState(), planetTime: { Sun: 7200, Moon: 3600 } }))!;
    expect(s.dignity).toEqual({});
    expect(s.planetTime).toEqual({ Sun: 7200, Moon: 3600 });
  });

  it('keeps Dignity across a save and load', () => {
    const store = createSaveStore(fakeStorage());
    const state = { ...initialState(), dignity: { Moon: 1800 } };
    expect(load(store.exportText(state))!.dignity).toEqual({ Moon: 1800 });
  });
});
