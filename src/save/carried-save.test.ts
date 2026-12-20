import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { importBuilt } from './built-import';
import { initialState, type GameState } from '../engine/engine';
import { begunAgain, BUILT_V30, fakeStorage, KEY, played } from './store.test-helper';
import { SAVE_VERSION } from './migrations';

const H = 3600;

/** `state` as version 9 saved it: no `carried`. */
const v9 = (state: GameState) => {
  const { carried: _, ...old } = state;
  return JSON.stringify({ format: 'hive', version: 9, revision: 1, savedAt: 0, state: encode(old) });
};

const load = (text: string) => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 10 of the save: the carried plate (spec 07)', () => {
  it('a new game never owes it', () => {
    expect(initialState().carried).toBe('never');
  });

  it('migrates a version 9 save whose planet time grants an option to the plate owed, the rest as it was, its attempt begun again by version 19', () => {
    // ☉ 5.5h is level 3, its first measure of propolis.
    const state: GameState = { ...played, planetTime: { Sun: 5.5 * H }, credited: 5.5 * H };
    expect(load(v9(state))).toEqual(begunAgain({ ...state, carried: 'owed' }));
  });

  it('migrates a version 9 save whose planet time grants none to the plate never owed, the rest as it was, its attempt begun again by version 19', () => {
    // `played`: ☉ 1.5h and ☿ 10 minutes, below any option.
    expect(load(v9(played))).toEqual(begunAgain({ ...played, carried: 'never' }));
  });

  it('the built-save import owes it when the imported planet time grants an option', () => {
    // The fixture: ☉ about 137h (level 11), ☽ 62.5h (level 12), ♄ 22.5h (level 7).
    expect(importBuilt(JSON.parse(BUILT_V30)).carried).toBe('owed');
  });

  it('the built-save import never owes it when the imported planet time grants none', () => {
    const built = JSON.parse(BUILT_V30);
    const short = { ...built, state: { ...built.state, planetTime: { Sun: 3600 } } };
    expect(importBuilt(short).carried).toBe('never');
  });

  it('round-trips each value exactly', () => {
    for (const carried of ['owed', 'seen', 'never'] as const) {
      const state = { ...played, carried };
      const text = createSaveStore(fakeStorage()).exportText(state);
      expect(JSON.parse(text).version).toBe(SAVE_VERSION);
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
    }
  });

  it('refuses a value of the wrong shape', () => {
    for (const carried of ['due', 1, null]) {
      const text = JSON.stringify({ format: 'hive', version: 10, revision: 1, savedAt: 0, state: encode({ ...initialState(), carried }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
