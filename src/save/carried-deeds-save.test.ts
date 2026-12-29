import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { importBuilt } from './built-import';
import { initialState, type Deeds, type GameState } from '../engine/engine';
import { beforePlanets, begunAgainUnsheeted, BUILT_V30, fakeStorage, KEY, played } from './store.test-helper';
import { SAVE_VERSION } from './migrations';

/** `state` as version 11 saved it: no `carriedDeeds`. */
const v11 = (state: GameState) => {
  const { carriedDeeds: _, ...old } = beforePlanets(state);
  return JSON.stringify({ format: 'hive', version: 11, revision: 1, savedAt: 0, state: encode(old) });
};

const load = (text: string) => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

/** Deeds that award nothing: only shells fallen. */
const NOTHING: Deeds = { swarms: 0, abyssCrossed: false, stonesMade: 0, unsealed: [], vowsFulfilled: [], shellsFallen: ['Mars'] };

describe('version 12 of the save: the carried plate’s achievements (spec 08)', () => {
  it('a new game never owes them', () => {
    expect(initialState().carriedDeeds).toBe('never');
  });

  it('migrates a version 11 save whose deeds award an achievement to them owed, the rest as it was, its attempt begun again by version 19', () => {
    const state: GameState = { ...played, carried: 'seen', deeds: { ...NOTHING, swarms: 2 }, carriedDeeds: 'owed' };
    expect(load(v11(state))).toEqual(begunAgainUnsheeted(state));
  });

  it('migrates a version 11 save whose deeds award none, or with no deeds, to them never owed, the rest as it was, its attempt begun again by version 19', () => {
    const state: GameState = { ...played, carried: 'owed', deeds: NOTHING, carriedDeeds: 'never' };
    expect(load(v11(state))).toEqual(begunAgainUnsheeted(state));
    const fresh: GameState = { ...played, deeds: null, carriedDeeds: 'never' };
    expect(load(v11(fresh))).toEqual(begunAgainUnsheeted(fresh));
  });

  it('the built-save import owes them for the fixture’s deeds (12 swarms, 5 planets unsealed)', () => {
    expect(importBuilt(JSON.parse(BUILT_V30)).carriedDeeds).toBe('owed');
  });

  it('the built-save import never owes them for a built save with no deed that awards one', () => {
    const built = JSON.parse(BUILT_V30);
    const none = { ...built, state: { ...built.state, swarms: 0, abyssCrossed: false, stonesMade: 0, unsealed: [], vows: {} } };
    expect(importBuilt(none).carriedDeeds).toBe('never');
  });

  it('round-trips each value exactly', () => {
    for (const carriedDeeds of ['owed', 'seen', 'never'] as const) {
      const state: GameState = { ...played, carriedDeeds };
      const text = createSaveStore(fakeStorage()).exportText(state);
      expect(JSON.parse(text).version).toBe(SAVE_VERSION);
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
    }
  });

  it('refuses a value of the wrong shape', () => {
    for (const carriedDeeds of ['due', 1, null]) {
      const text = JSON.stringify({ format: 'hive', version: 12, revision: 1, savedAt: 0, state: encode({ ...initialState(), carriedDeeds }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
