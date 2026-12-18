import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { DEFAULT_ORDERS, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY, pushedBack } from './store.test-helper';

/** A first session played out and dismissed, the soldiers' share set to 70%, and the push and rally set: in tending. */
const tended = (): GameState => {
  const s = saved(50);
  const at = s.clock!;
  return acted(s, { type: 'setCastes', soldiers: 70, at }, { type: 'setPush', push: 'heart', at }, { type: 'setRally', rally: '7,0', at });
};

/**
 * `state` as version 14 saved it: caste broods for soldiers and nurses in
 * place of builders and nurses, a nurse share in place of the caste mix, a
 * wax strength level, and no cell levels.
 */
const v14 = (state: GameState): string => {
  const { levels: _, ...rest } = state;
  const { builders: _b, nurses: _n, ...hive } = state.hive;
  const { capped: _c, builders: _w, first: _f, nurses: _s, ...orders } = state.orders;
  const old = {
    ...rest,
    hive: { ...hive, soldierBrood: 7.5, nurseBrood: 2.25 },
    orders: { ...orders, nurses: 10 },
    strength: { ...state.strength, levels: { brood: state.strength.levels.brood, stingers: state.strength.levels.stingers, wax: 2 } },
  };
  return JSON.stringify({ format: 'hive', version: 14, revision: 1, savedAt: 0, state: encode(old) });
};

describe('version 15 of the save: the tended hive’s castes, a stop-gap until #350', () => {
  it('loads a version 14 save with no builders or nurses kept, the brood and the soldiers’ share kept', () => {
    const state = tended();
    // Played on today's rules the session hatched builders and built up cells, which version 14 never had.
    expect(state.hive.builders).toBeGreaterThan(0);
    expect(Object.keys(state.levels).length).toBeGreaterThan(0);
    const loaded = createSaveStore(fakeStorage({ [KEY]: v14(state) })).load()!;
    expect(loaded.hive).toEqual({ ...state.hive, builders: 0, nurses: 0 });
    expect(loaded.hive.brood).toBe(state.hive.brood);
    expect('soldierBrood' in loaded.hive).toBe(false);
    expect('nurseBrood' in loaded.hive).toBe(false);
    expect(loaded.orders.soldiers).toBe(70);
  });

  it('gives it the default caste mix, its push and rally kept, no wax level and no cell levels', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v14(tended()) })).load()!;
    expect(loaded.orders).toEqual({ ...DEFAULT_ORDERS, soldiers: 70, push: 'heart', rally: '7,0' });
    // Version 16 adds foragers and craft (#343).
    expect(loaded.strength.levels).toEqual({ foragers: 0, craft: 0, stingers: 0, brood: 0, waxProcessing: 0 });
    expect(loaded.levels).toEqual({});
  });

  it('loads the rest as it was', () => {
    const state = tended();
    const loaded = createSaveStore(fakeStorage({ [KEY]: v14(state) })).load()!;
    expect({ ...loaded, hive: state.hive, levels: state.levels }).toEqual(pushedBack(state));
  });

  it('writes at the version now', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v14(tended()) })).load()!;
    const text = createSaveStore(fakeStorage()).exportText(loaded);
    expect(SAVE_VERSION).toBe(19);
    expect(JSON.parse(text).version).toBe(19);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: loaded });
  });
});
