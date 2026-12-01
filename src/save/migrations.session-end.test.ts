/** Saves across spec 11's session end (#90): the v21 → v22 migration, and the settings saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import { newGame, NONE_AWAY, type GameState } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 21 wrote it: no settings, and no stretch on the session. */
const v21 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  const { overrun: _o, mute: _m, session, ...older } = blob.state;
  const { stretch: _s, ...oldSession } = session;
  return JSON.stringify({ ...blob, version: 21, state: { ...older, session: oldSession } });
};

/** `state` saved and loaded back through a fresh store, or null when the load refuses it. */
const roundTrip = (state: GameState): GameState | null => {
  const storage = fakeStorage();
  createSaveStore(storage).save(state);
  return createSaveStore(storage).load();
};

describe('save version 22', () => {
  it('is followed by version 23 (archived habits, #92)', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(newGame());
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThan(22);
  });

  it('loads a version-21 save with Overrun on, the chime not muted and no hidden stretch held, and nothing else changed', () => {
    expect(load(v21(played))).toEqual({ ...played, overrun: true, mute: false, session: { ...played.session, stretch: NONE_AWAY } });
  });

  it('round-trips both settings', () => {
    const set = { ...newGame(), overrun: false, mute: true };
    expect(roundTrip(set)).toMatchObject({ overrun: false, mute: true });
  });

  it('refuses a save whose settings are not booleans', () => {
    expect(roundTrip({ ...newGame(), mute: 'yes' } as unknown as GameState)).toBeNull();
  });
});
