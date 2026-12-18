import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { DEFAULT_ORDERS, initialState, NO_TALLY, type GameState } from '../engine/engine';
import { fakeStorage, KEY, played } from './store.test-helper';
import { D } from '../engine/num';

/** `counts` as version 10 kept them: comb and fort (retired since), no spur or nectary. */
const old = ({ comb }: GameState['hive']['deployed']) => ({ comb, fort: 0 });

/** `state` as version 10 saved it: its counts by kind with no spur or nectary, the hive's and a return report's start's, a soldier brood and no builders or nurses, the orders a soldiers' share, a push and a rally marker, and no cell levels. */
const v10 = (state: GameState) => {
  const from = state.session.from && { ...state.session.from, deployed: old(state.session.from.deployed), buildingsLost: old(state.session.from.buildingsLost) };
  const { builders: _, nurses: __, ...hive } = state.hive;
  const { soldiers, push, rally } = state.orders;
  const { levels: ___, ...rest } = state;
  const kept = { ...rest, orders: { soldiers, push, rally }, hive: { ...hive, soldierBrood: 0, deployed: old(state.hive.deployed), buildingsLost: old(state.hive.buildingsLost) }, session: { ...state.session, from } };
  return JSON.stringify({ format: 'hive', version: 10, revision: 1, savedAt: 0, state: encode(kept) });
};

describe('version 11 of the save: the spur and the nectary (spec 07)', () => {
  it('migrates a version 10 save to no spur or nectary deployed or lost, the rest as it was', () => {
    const none = { nursery: 0, lodge: 0, armoury: 0, comb: 0, chandlery: 0, nectary: 0 };
    const from = { ground: 4, cellsTaken: 1, cellsLost: 0, deposits: { '4': 0, '8': 0 }, honey: D(10), bees: 20, toHeart: 9, played: 60, deployed: { ...none, comb: 1 }, buildingsLost: none, jelly: D(0), tally: NO_TALLY };
    const state: GameState = { ...played, session: { ...played.session, from }, hive: { ...played.hive, deployed: { ...none, comb: 2 }, buildingsLost: { ...none, comb: 1 } } };
    // Version 15 keeps no builders or nurses.
    expect(createSaveStore(fakeStorage({ [KEY]: v10(state) })).load()).toEqual({ ...state, hive: { ...state.hive, builders: 0, nurses: 0 } });
  });

  it('round-trips every kind deployed and lost exactly', () => {
    const state: GameState = { ...played, buildings: { '0,1': 'armoury', '1,0': 'nectary' }, hive: { ...played.hive, deployed: { nursery: 1, lodge: 4, armoury: 2, comb: 0, chandlery: 1, nectary: 3 }, buildingsLost: { nursery: 0, lodge: 1, armoury: 1, comb: 0, chandlery: 0, nectary: 2 } } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(19);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses counts with no spur or no nectary at version 11', () => {
    const fresh = initialState();
    const { nectary: _, ...noNectary } = fresh.hive.deployed;
    for (const deployed of [old(fresh.hive.deployed), noNectary]) {
      const text = JSON.stringify({ format: 'hive', version: 11, revision: 1, savedAt: 0, state: encode({ ...fresh, hive: { ...fresh.hive, deployed } }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('the nurse in the save (spec 07; spec 02, The tended hive)', () => {
  it('migrates a version 10 save to no nurses and the default caste mix, its soldiers’ share as it was', () => {
    const state: GameState = { ...played, orders: { ...played.orders, soldiers: 55 } };
    const loaded = createSaveStore(fakeStorage({ [KEY]: v10(state) })).load();
    expect(loaded!.orders).toEqual({ ...DEFAULT_ORDERS, soldiers: 55 });
    expect(loaded!.hive.nurses).toBe(0);
  });

  it('round-trips the nurses kept and what each kept caste wants exactly', () => {
    // No play makes nurses now (#342 brings the nursery), so they are spread over the state.
    const state: GameState = { ...played, orders: { ...played.orders, nurses: 3, builders: 'all', first: 'builders' }, hive: { ...played.hive, nurses: 2 } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });
});
