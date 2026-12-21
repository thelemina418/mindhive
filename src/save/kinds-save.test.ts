import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { initialState, NO_TALLY, type GameState } from '../engine/engine';
import { begunAgain, fakeStorage, KEY, played } from './store.test-helper';
import { SAVE_VERSION } from './migrations';
import { D } from '../engine/num';

/** `counts` as version 10 kept them: comb and fort (both buildings retired since), no spur or nectary; its nurseries stand in for its combs. */
const old = ({ nursery }: GameState['hive']['deployed']) => ({ comb: nursery, fort: 0 });

/** `state` as version 10 saved it: its counts by kind with no spur or nectary, the hive's and a return report's start's, a soldier brood and no builders or nurses, the orders a soldiers' share, a push and a rally marker, and no cell levels. */
const v10 = (state: GameState) => {
  const from = state.session.from && { ...state.session.from, deployed: old(state.session.from.deployed), buildingsLost: old(state.session.from.buildingsLost) };
  const { builders: _, nurses: __, ...hive } = state.hive;
  const { soldiers, aim: push, beeline } = state.orders;
  const { levels: ___, ...rest } = state;
  const kept = { ...rest, orders: { soldiers, push, rally: beeline?.cells[0] ?? null }, hive: { ...hive, soldierBrood: 0, deployed: old(state.hive.deployed), buildingsLost: old(state.hive.buildingsLost) }, session: { ...state.session, from } };
  return JSON.stringify({ format: 'hive', version: 10, revision: 1, savedAt: 0, state: encode(kept) });
};

describe('version 11 of the save: the spur and the nectary (spec 07)', () => {
  it('migrates a version 10 save, its attempt begun again by version 19', () => {
    const none = { nursery: 0, lodge: 0, armoury: 0, chandlery: 0, nectary: 0 };
    const from = { ground: 4, cellsTaken: 1, cellsLost: 0, deposits: { '4': 0, '8': 0 }, honey: D(10), bees: 20, toHeart: 9, played: 60, deployed: { ...none, nursery: 1 }, buildingsLost: none, jelly: D(0), tally: NO_TALLY };
    const state: GameState = { ...played, session: { ...played.session, from }, hive: { ...played.hive, deployed: { ...none, nursery: 2 }, buildingsLost: { ...none, nursery: 1 } } };
    expect(createSaveStore(fakeStorage({ [KEY]: v10(state) })).load()).toEqual(begunAgain(state));
  });

  it('round-trips every kind deployed and lost exactly', () => {
    const state: GameState = { ...played, buildings: { '0,1': 'armoury', '1,0': 'nectary' }, hive: { ...played.hive, deployed: { nursery: 1, lodge: 4, armoury: 2, chandlery: 1, nectary: 3 }, buildingsLost: { nursery: 0, lodge: 1, armoury: 1, chandlery: 0, nectary: 2 } } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses counts missing a kind', () => {
    const fresh = initialState();
    const { nectary: _, ...noNectary } = fresh.hive.deployed;
    for (const deployed of [old(fresh.hive.deployed), noNectary]) {
      const text = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...fresh, hive: { ...fresh.hive, deployed } }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('the nurse in the save (spec 07; spec 02, The tended hive)', () => {
  it('round-trips the nurses kept and what each kept caste wants exactly', () => {
    // No play makes nurses now (#342 brings the nursery), so they are spread over the state.
    const state: GameState = { ...played, orders: { ...played.orders, nurses: 3, builders: 'all', first: 'builders' }, hive: { ...played.hive, nurses: 2 } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });
});
