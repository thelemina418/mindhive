import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import type { GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY, pushedBack } from './store.test-helper';

/** A first session played out and dismissed, a stingers level and two brood levels bought: in tending. */
const bought = (): GameState => {
  const s = saved(30);
  const at = s.clock!;
  return acted(s, { type: 'buyLevel', kind: 'stingers', at }, { type: 'buyLevel', kind: 'brood', levels: 2, at });
};

/** `state` as version 15 saved it: strength in brood and stingers alone. */
const v15 = (state: GameState): string => {
  const { brood, stingers } = state.strength.levels;
  const old = { ...state, strength: { ...state.strength, levels: { brood, stingers } } };
  return JSON.stringify({ format: 'hive', version: 15, revision: 1, savedAt: 0, state: encode(old) });
};

describe('version 16 of the save: strength in four kinds (#343)', () => {
  it('loads a version 15 save with foragers and craft at level 0, its brood and stingers kept', () => {
    const state = bought();
    const loaded = createSaveStore(fakeStorage({ [KEY]: v15(state) })).load()!;
    expect(loaded.strength.levels).toEqual({ foragers: 0, craft: 0, stingers: 1, brood: 2, waxProcessing: 0 });
    expect(loaded).toEqual(pushedBack(state));
  });

  it('writes at the version now, and reads its own write back', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v15(bought()) })).load()!;
    const text = createSaveStore(fakeStorage()).exportText(loaded);
    expect(SAVE_VERSION).toBe(18);
    expect(JSON.parse(text).version).toBe(18);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: loaded });
  });
});
