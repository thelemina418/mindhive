import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { initialState, NO_TALLY, type GameState } from '../engine/engine';
import { begunAgain, fakeStorage, KEY, played } from './store.test-helper';
import { SAVE_VERSION } from './migrations';
import { D } from '../engine/num';

/** Counts by kind as version 10 kept them: combs and forts, both buildings retired since. */
const OLD = { comb: 2, fort: 1 };

/** `state` as version 10 saved it: its counts by kind as they were then, the hive's and a report's start's, a soldier brood and no builders or nurses, the orders a soldiers' share, a push and a rally marker, and no cell levels. */
const v10 = (state: GameState) => {
  const from = state.session.from && { ...state.session.from, deployed: OLD, buildingsLost: OLD };
  const { trained: _, training: __, ...hive } = state.hive;
  const { levels: ___, ...rest } = state;
  const kept = { ...rest, orders: { soldiers: 40, push: state.orders.aim, rally: null }, buildings: { '0,1': 'comb' }, hive: { ...hive, soldierBrood: 0, deployed: OLD, buildingsLost: OLD }, session: { ...state.session, from } };
  return JSON.stringify({ format: 'hive', version: 10, revision: 1, savedAt: 0, state: encode(kept) });
};

const now = (state: unknown): string => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state) });

describe('the buildings in the save', () => {
  it('migrates a version 10 save, with a start its session kept, its attempt begun again by version 37', () => {
    const none = { heart: 0, nursery: 0, lodge: 0, armoury: 0, chandlery: 0, shrine: 0 };
    const from = { ground: 4, cellsTaken: 1, cellsLost: 0, deposits: { '4': 0, '8': 0 }, honey: D(10), bees: 20, toHeart: 9, played: 60, buildingsLost: none, jelly: D(0), tally: NO_TALLY };
    const state: GameState = { ...played, session: { ...played.session, from } };
    expect(createSaveStore(fakeStorage({ [KEY]: v10(state) })).load()).toEqual(begunAgain(state));
  });

  it('round-trips each building, its cell and the times she took it exactly, one on ground of hers too', () => {
    const buildings = { heart: { level: 3, cell: '0,0' }, nursery: { level: 0, cell: null }, lodge: { level: 1, cell: '1,0' }, armoury: { level: 12, cell: '9,0' }, chandlery: { level: 2, cell: '0,1' }, shrine: { level: 0, cell: null } };
    const state: GameState = { ...played, buildings, hive: { ...played.hive, buildingsLost: { heart: 0, nursery: 0, lodge: 1, armoury: 1, chandlery: 0, shrine: 0 } } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses buildings of the wrong shape, or counts missing a kind', () => {
    const fresh = initialState();
    const { armoury: _, ...noArmoury } = fresh.hive.buildingsLost;
    const at = (kind: string, building: unknown): unknown => ({ ...fresh, buildings: { ...fresh.buildings, [kind]: building } });
    const wrong: unknown[] = [
      at('lodge', { level: 1, cell: '99,99' }),
      at('lodge', { level: 1, cell: null }),
      at('lodge', { level: 0, cell: '1,0' }),
      at('lodge', { level: 1.5, cell: '1,0' }),
      at('lodge', undefined),
      // Only the Heart stands on the Heart's cell, and always there.
      at('lodge', { level: 1, cell: '0,0' }),
      at('heart', { level: 1, cell: '1,0' }),
      // Two on one cell.
      { ...fresh, buildings: { ...fresh.buildings, lodge: { level: 1, cell: '1,0' }, armoury: { level: 1, cell: '1,0' } } },
      { ...fresh, hive: { ...fresh.hive, buildingsLost: noArmoury } },
      { ...fresh, hive: { ...fresh.hive, buildingsLost: { ...fresh.hive.buildingsLost, lodge: 0.5 } } },
    ];
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(now(state)), JSON.stringify((state as GameState).buildings)).toEqual({ ok: false, refusal: 'unreadable' });
  });
});

describe('training in the save (spec 09, Bees)', () => {
  it('round-trips the bees trained, the next of each, what is wanted and the training queue exactly', () => {
    const state: GameState = {
      ...played,
      orders: { ...played.orders, wants: { nurses: 3, builders: 'all', soldiers: 0, chandlers: 4, melissae: 2 }, queue: ['builders', 'chandlers', 'nurses'] },
      hive: { ...played.hive, trained: { nurses: 2, builders: 1, soldiers: 0, chandlers: 3, melissae: 0 }, training: { nurses: 0.35, builders: 1, soldiers: 0, chandlers: 0.5, melissae: 0 } },
    };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses orders or castes of the wrong shape', () => {
    const fresh = initialState();
    const wrong: unknown[] = [
      { ...fresh, orders: { ...fresh.orders, wants: { ...fresh.orders.wants, nurses: -1 } } },
      { ...fresh, orders: { ...fresh.orders, wants: { ...fresh.orders.wants, soldiers: 'some' } } },
      { ...fresh, orders: { ...fresh.orders, wants: { nurses: 1 } } },
      { ...fresh, orders: { ...fresh.orders, queue: ['workers'] } },
      { ...fresh, orders: { ...fresh.orders, queue: ['nurses', 'nurses'] } },
      { ...fresh, orders: { ...fresh.orders, queue: undefined } },
      { ...fresh, hive: { ...fresh.hive, trained: { nurses: 1.5, builders: 0, soldiers: 0 } } },
      { ...fresh, hive: { ...fresh.hive, trained: { nurses: 1, builders: 0 } } },
      // More trained than hatched.
      { ...fresh, hive: { ...fresh.hive, trained: { nurses: 20, builders: 16, soldiers: 1 } } },
      { ...fresh, hive: { ...fresh.hive, training: { nurses: Number.NaN, builders: 0, soldiers: 0 } } },
    ];
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(now(state)), JSON.stringify((state as GameState).orders)).toEqual({ ok: false, refusal: 'unreadable' });
  });
});
