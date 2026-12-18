import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import type { GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** A first session played out and dismissed, a point bought, an armoury standing on 0,1 with a champion trained and a level ordered, and a comb site on 9,0: in tending. */
const tended = (): GameState => {
  const s = saved(50);
  const at = s.clock!;
  return acted(s, { type: 'buyPoint', at }, { type: 'place', kind: 'armoury', cell: '0,1', at }, { type: 'place', kind: 'comb', cell: '9,0', at }, { type: 'train', at }, { type: 'orderLevel', cell: '0,1', at });
};

/**
 * `state` as version 16 saved it: a fort standing on 1,0 and a spur marked
 * on 9,1 beside what stands; counts by kind of comb, fort, spur and nectary;
 * no building levels, build-up order, training, champions or stretch; and
 * the Grimoire's Fort and Spur read.
 */
const v16 = (state: GameState): string => {
  const { buildingLevels: _, ...rest } = state;
  const { champions: _c, raising: _r, ...hive } = state.hive;
  const { buildUp: _b, train: _t, ...orders } = state.orders;
  const counts = { comb: 1, fort: 2, spur: 1, nectary: 0 };
  const old = {
    ...rest,
    buildings: { ...state.buildings, '1,0': 'fort' },
    sites: { ...state.sites, '9,1': 'spur' },
    hive: { ...hive, deployed: counts, buildingsLost: counts },
    orders,
    grimoire: { ...state.grimoire, seen: [...state.grimoire.seen, 'Fort', 'Spur', 'Comb'] },
  };
  return JSON.stringify({ format: 'hive', version: 16, revision: 1, savedAt: 0, state: encode(old) });
};

describe('version 17 of the save: buildings on points, a stop-gap until #350', () => {
  it('drops the retired kinds, standing or marked, and keeps every other building and site', () => {
    const state = tended();
    const loaded = createSaveStore(fakeStorage({ [KEY]: v16(state) })).load()!;
    expect(loaded.buildings).toEqual({ '0,1': 'armoury' });
    expect(loaded.sites).toEqual({ '9,0': 'comb' });
  });

  it('recasts the counts by kind, the comb’s and the nectary’s kept, and drops the retired kinds’ Grimoire entries', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v16(tended()) })).load()!;
    const counts = { nursery: 0, lodge: 0, armoury: 0, comb: 1, chandlery: 0, nectary: 0 };
    expect(loaded.hive.deployed).toEqual(counts);
    expect(loaded.hive.buildingsLost).toEqual(counts);
    expect(loaded.grimoire.seen).toContain('Comb');
    expect(loaded.grimoire.seen).not.toContain('Fort');
    expect(loaded.grimoire.seen).not.toContain('Spur');
  });

  it('gives no building levels, an empty build-up order, the training on and no champions', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v16(tended()) })).load()!;
    expect(loaded.buildingLevels).toEqual({});
    expect(loaded.orders.buildUp).toEqual([]);
    expect(loaded.orders.train).toBe(true);
    expect(loaded.hive.champions).toBe(0);
    expect(loaded.hive.raising).toBe(false);
  });

  it('writes at the version now, and round-trips building levels, the build-up order, the training and champions exactly', () => {
    const state = acted(tended(), { type: 'setTraining', on: false, at: tended().clock! });
    expect(state.hive.champions).toBe(1);
    expect(state.orders.buildUp).toEqual(['0,1']);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(SAVE_VERSION).toBe(18);
    expect(JSON.parse(text).version).toBe(18);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });
});
