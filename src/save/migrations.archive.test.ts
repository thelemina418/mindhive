/** Saves across archived habits (#92): the v21 → v22 migration, and the flag saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import { apply, type GameState } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 21 wrote it: its habits with no archived flag. */
const v21 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  const habits = blob.state.habits.map(({ archived: _a, ...h }: Record<string, unknown>) => h);
  return JSON.stringify({ ...blob, version: 21, state: { ...blob.state, habits } });
};

/** `state` saved and loaded back through a fresh store, or null when the load refuses it. */
const roundTrip = (state: GameState): GameState | null => {
  const storage = fakeStorage();
  createSaveStore(storage).save(state);
  return createSaveStore(storage).load();
};

describe('save version 22', () => {
  it('is the version written', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(played);
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(22);
    expect(SAVE_VERSION).toBe(22);
  });

  it('loads a version-21 save with every habit kept and none archived, and nothing else changed', () => {
    expect(load(v21(played))).toEqual(played);
    expect(load(v21(played))!.habits.map((h) => h.archived)).toEqual([false, false]);
  });

  it('round-trips an archived habit', () => {
    const archived = apply(played, { type: 'archiveHabit', habit: 'h1', at: 0 });
    expect(roundTrip(archived)!.habits.map((h) => h.archived)).toEqual([true, false]);
  });

  it('refuses a save whose habit flag is not a boolean', () => {
    const bad = { ...played, habits: [{ ...played.habits[0]!, archived: 'yes' }] } as unknown as GameState;
    expect(roundTrip(bad)).toBeNull();
  });
});
