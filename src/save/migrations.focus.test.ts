/** Saves across spec 10's focus sessions (#81): the v19 → v20 migration (the mode renamed, the plan), and the plan saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import { initialState, type GameState } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 19 wrote it: the session mode `flow`, and `lastHabit` in place of the plan. */
const v19 = (state: GameState, lastHabit: string | null): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  const { plan: _plan, ...older } = blob.state;
  const session = older.session.mode === 'focus' ? { ...older.session, mode: 'flow' } : older.session;
  return JSON.stringify({ ...blob, version: 19, state: { ...older, session, lastHabit } });
};

/** `state` saved and loaded back through a fresh store, or null when the load refuses it. */
const roundTrip = (state: GameState): GameState | null => {
  const storage = fakeStorage();
  createSaveStore(storage).save(state);
  return createSaveStore(storage).load();
};

describe('save version 20', () => {
  it('is the version written', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState());
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(20);
    expect(SAVE_VERSION).toBe(20);
  });

  describe('a version-19 save', () => {
    it('caught in a session loads in focus, its accounting kept', () => {
      const loaded = load(v19(played, 'h3'))!;
      expect(loaded).not.toBeNull();
      expect(loaded.session).toEqual(played.session);
      expect(loaded.session.mode).toBe('focus');
    });

    it('takes its last-used habit as the plan’s habit, with no length, so the sheet opens as before', () => {
      expect(load(v19(played, 'h3'))!.plan).toEqual({ habit: 'h3', length: null });
      expect(load(v19(initialState(), null))!.plan).toEqual({ habit: null, length: null });
    });

    it('in tending loads in tending', () => {
      expect(load(v19(initialState(), null))!.session.mode).toBe('tending');
    });
  });

  it('round-trips the plan, timed and untimed', () => {
    expect(roundTrip({ ...played, plan: { habit: 'h1', length: 90 } })!.plan).toEqual({ habit: 'h1', length: 90 });
    expect(roundTrip({ ...played, plan: { habit: 'h1', length: 'untimed' } })!.plan).toEqual({ habit: 'h1', length: 'untimed' });
  });

  it('round-trips an untimed session', () => {
    const untimed = { ...played, session: { ...played.session, minutes: null } };
    expect(roundTrip(untimed)!.session.minutes).toBeNull();
  });

  it('refuses a save whose plan is malformed', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(initialState()));
    for (const plan of [null, {}, { habit: 3, length: null }, { habit: null, length: 'forever' }, { habit: null, length: 9 }, { habit: null, length: 12.5 }, { habit: null }]) {
      expect(load(JSON.stringify({ ...blob, state: { ...blob.state, plan } }))).toBeNull();
    }
  });
});
