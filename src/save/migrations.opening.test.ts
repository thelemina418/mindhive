/** Saves across spec 10's Opening (#85): the v20 → v21 migration, and the flag saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import { newGame, type GameState } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 20 wrote it: with no Opening flag. */
const v20 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  const { openingSeen: _seen, ...older } = blob.state;
  return JSON.stringify({ ...blob, version: 20, state: older });
};

/** `state` saved and loaded back through a fresh store, or null when the load refuses it. */
const roundTrip = (state: GameState): GameState | null => {
  const storage = fakeStorage();
  createSaveStore(storage).save(state);
  return createSaveStore(storage).load();
};

describe('save version 21', () => {
  it('is followed by version 22 (archived habits, #92)', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(newGame());
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThan(21);
  });

  it('loads a version-20 save with the Opening left, since its game is under way, and nothing else changed', () => {
    expect(load(v20(played))).toEqual({ ...played, openingSeen: true });
    expect(load(v20(newGame()))!.openingSeen).toBe(true);
  });

  it('imports a version-20 save with the Opening left', () => {
    const imported = createSaveStore(fakeStorage()).importText(v20(newGame()));
    expect(imported.ok && imported.state.openingSeen).toBe(true);
  });

  it('round-trips the flag, so a new game reloaded before Begin still shows the Opening', () => {
    expect(roundTrip(newGame())!.openingSeen).toBe(false);
    expect(roundTrip({ ...newGame(), openingSeen: true })!.openingSeen).toBe(true);
  });

  it('refuses a save whose flag is not a boolean', () => {
    expect(roundTrip({ ...newGame(), openingSeen: 'yes' } as unknown as GameState)).toBeNull();
  });
});
