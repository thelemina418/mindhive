import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { advanceTo, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { beforeChanges, fakeStorage, KEY } from './store.test-helper';

/** A hive in tending with the tick box No more soldiers than the front can use turned off. */
function pastUse(): GameState {
  const s = saved(50);
  return advanceTo(acted(s, { type: 'setOnlyUsable', onlyUsable: false, at: s.clock! }), s.clock!);
}

/** `state` as version 20 saved it: the tick box under its old name, `capped`. */
const v20 = (state: GameState): string => {
  const { onlyUsable, ...orders } = state.orders;
  return JSON.stringify({ format: 'hive', version: 20, revision: 1, savedAt: 0, state: encode({ ...state, orders: { ...orders, capped: onlyUsable } }) });
};

describe('version 21 of the save: the soldiers kept to what the front can use, renamed', () => {
  it('keeps the tick box as it was, under its new name', () => {
    const state = beforeChanges(pastUse());
    const loaded = createSaveStore(fakeStorage({ [KEY]: v20(state) })).load()!;
    expect(loaded.orders.onlyUsable).toBe(false);
    expect(loaded).toEqual(state);
  });

  it('writes at the version now', () => {
    const text = createSaveStore(fakeStorage()).exportText(pastUse());
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
  });
});
