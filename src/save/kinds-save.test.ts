import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { initialState, type GameState } from '../engine/engine';
import { fakeStorage, KEY, played } from './store.test-helper';
import { D } from '../engine/num';

/** `counts` as version 10 kept them: comb and fort, no spur or nectary. */
const old = ({ comb, fort }: GameState['hive']['deployed']) => ({ comb, fort });

/** `state` as version 10 saved it: its counts by kind with no spur or nectary, the hive's and a return report's start's. */
const v10 = (state: GameState) => {
  const from = state.session.from && { ...state.session.from, deployed: old(state.session.from.deployed), buildingsLost: old(state.session.from.buildingsLost) };
  const kept = { ...state, hive: { ...state.hive, deployed: old(state.hive.deployed), buildingsLost: old(state.hive.buildingsLost) }, session: { ...state.session, from } };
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
    expect(JSON.parse(text).version).toBe(11);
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
