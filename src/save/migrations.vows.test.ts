/** Saves across spec 17's vows (#194): the v29 → v30 migration, and the vows saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import { initialState, NO_VOWS, type GameState } from '../engine/engine';
import { edited } from '../engine/scenario.test-helper';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 29 wrote it: with no vows. */
const v29 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.vows;
  return JSON.stringify({ ...blob, version: 29 });
};

/** `played` with vows taken, fulfilled and rewarding, and nothing else changed: a save shape for the migration, which no play reaches. */
const vowed: GameState = edited((s) => ({ ...s, vows: { taken: ['Weight', 'Regrowth'], fulfilled: ['Weight'], rewards: ['Weight'] } }))(played);

describe('vows in a save', () => {
  it('is in every version written since 30', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(30);
  });

  it('loads a version-29 save with no vow taken, fulfilled or rewarding, and nothing else changed', () => {
    expect(load(v29(vowed))).toEqual(played);
    expect(load(v29(initialState()))!.vows).toEqual(NO_VOWS);
  });

  it('round-trips the vows', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(vowed);
    expect(createSaveStore(storage).load()!.vows).toEqual(vowed.vows);
  });

  it('refuses a save whose vows name no vow', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(initialState()));
    for (const vows of [{ ...NO_VOWS, taken: ['Haste'] }, { ...NO_VOWS, fulfilled: [3] }, { taken: [], fulfilled: [] }, null]) {
      expect(load(JSON.stringify({ ...blob, state: { ...blob.state, vows } }))).toBeNull();
    }
  });
});
