/** Saves across spec 19's element levels (#206): the v30 → v31 migration, and the levels saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import { initialState, type GameState } from '../engine/engine';
import { edited } from '../engine/scenario.test-helper';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 30 wrote it: with no element levels. */
const v30 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.elements;
  return JSON.stringify({ ...blob, version: 30 });
};

/** `played`, mid-session, holding 🜂 and raw qi bought in an earlier tending: edited in, as `played` is in focus. */
const levelled: GameState = edited((s) => ({ ...s, elements: { Fire: 1, Raw: 1 } }))(played);

describe('element levels in a save', () => {
  it('are in every version written since 31', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(31);
  });

  it('loads a version-30 save with every element level at 0, and nothing else changed', () => {
    expect(load(v30(played))).toEqual(played);
    expect(load(v30(initialState()))!.elements).toEqual({});
  });

  it('round-trip', () => {
    expect(levelled.elements).toEqual({ Fire: 1, Raw: 1 });
    const storage = fakeStorage();
    createSaveStore(storage).save(levelled);
    expect(createSaveStore(storage).load()!.elements).toEqual({ Fire: 1, Raw: 1 });
  });

  it('refuses a save whose element levels name no element level or are not whole', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(initialState()));
    for (const elements of [{ Spirit: 1 }, { Fire: 1.5 }, { Raw: -1 }, null]) {
      expect(load(JSON.stringify({ ...blob, state: { ...blob.state, elements } }))).toBeNull();
    }
  });
});
