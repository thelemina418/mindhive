import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { initialState, type GameState } from '../engine/engine';
import { fakeStorage, KEY, played } from './store.test-helper';
import { D } from '../engine/num';

/** `counts` as version 10 kept them: comb and fort, no spur or nectary. */
const old = ({ comb, fort }: GameState['hive']['deployed']) => ({ comb, fort });

/** `state` as version 10 saved it: its counts by kind with no spur or nectary, the hive's and a return report's start's, and no nurses in the orders or the brood. */
const v10 = (state: GameState) => {
  const from = state.session.from && { ...state.session.from, deployed: old(state.session.from.deployed), buildingsLost: old(state.session.from.buildingsLost) };
  const { nurseBrood: _, ...hive } = state.hive;
  const { nurses: __, ...orders } = state.orders;
  const kept = { ...state, orders, hive: { ...hive, deployed: old(state.hive.deployed), buildingsLost: old(state.hive.buildingsLost) }, session: { ...state.session, from } };
  return JSON.stringify({ format: 'hive', version: 10, revision: 1, savedAt: 0, state: encode(kept) });
};

describe('version 11 of the save: the spur and the nectary (spec 07)', () => {
  it('migrates a version 10 save to no spur or nectary deployed or lost, the rest as it was', () => {
    const from = { ground: 4, cellsTaken: 1, cellsLost: 0, deposits: { '4': 0, '8': 0 }, honey: D(10), bees: 20, toHeart: 9, played: 60, deployed: { comb: 1, fort: 0, spur: 0, nectary: 0 }, buildingsLost: { comb: 0, fort: 0, spur: 0, nectary: 0 }, jelly: D(0) };
    const state: GameState = { ...played, session: { ...played.session, from }, hive: { ...played.hive, deployed: { comb: 2, fort: 1, spur: 0, nectary: 0 }, buildingsLost: { comb: 1, fort: 0, spur: 0, nectary: 0 } } };
    expect(createSaveStore(fakeStorage({ [KEY]: v10(state) })).load()).toEqual(state);
  });

  it('round-trips spurs and nectaries deployed and lost exactly', () => {
    const state: GameState = { ...played, buildings: { '0,1': 'spur', '1,0': 'nectary' }, hive: { ...played.hive, deployed: { comb: 0, fort: 0, spur: 2, nectary: 3 }, buildingsLost: { comb: 0, fort: 0, spur: 1, nectary: 2 } } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(12);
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

describe('version 11 of the save: the nurse (spec 07)', () => {
  it('migrates a version 10 save to a nurse share of 0 and no nurses, its soldiers’ share and build plan as they were', () => {
    const state: GameState = { ...played, orders: { ...played.orders, soldiers: 55 }, buildPlan: { kinds: ['fort', 'comb'], next: 1 } };
    const loaded = createSaveStore(fakeStorage({ [KEY]: v10(state) })).load();
    expect(loaded).toEqual(state);
    expect(loaded!.orders).toEqual({ soldiers: 55, nurses: 0, push: 'wide', rally: null });
    expect(loaded!.hive.nurseBrood).toBe(0);
  });

  it('round-trips a nurse share and the nurses hatched exactly', () => {
    const state: GameState = { ...played, orders: { ...played.orders, soldiers: 30, nurses: 15 }, hive: { ...played.hive, nurseBrood: 2.75 } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a nurse share off its steps or with the soldiers’ over 100, and a nurse brood with the soldiers’ over the brood', () => {
    const fresh = initialState();
    const wrong: GameState[] = [
      { ...fresh, orders: { ...fresh.orders, nurses: 7 } },
      { ...fresh, orders: { ...fresh.orders, soldiers: 50, nurses: 55 } },
      { ...fresh, hive: { ...fresh.hive, nurseBrood: -1 } },
      { ...fresh, hive: { ...fresh.hive, nurseBrood: fresh.hive.brood - fresh.hive.soldierBrood + 1 } },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 11, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
