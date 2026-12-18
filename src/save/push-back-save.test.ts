import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { HEART, initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** A first session on Lilith played out and dismissed: ground taken, walls laid and her husks on their way. */
const tended = (): GameState => saved(50);

/** `state` as version 17 saved it: no walls, no husks, no walls kept, no wax processing and no chandlery. */
const v17 = (state: GameState): string => {
  const { walls: _, husks: __, ...rest } = state;
  const { keep: ___, ...orders } = state.orders;
  const { waxProcessing: ____, ...levels } = state.strength.levels;
  const { chandlery: _____, ...deployed } = state.hive.deployed;
  const { chandlery: ______, ...buildingsLost } = state.hive.buildingsLost;
  const old = { ...rest, orders, strength: { ...state.strength, levels }, hive: { ...state.hive, deployed, buildingsLost } };
  return JSON.stringify({ format: 'hive', version: 17, revision: 1, savedAt: 0, state: encode(old as unknown as GameState) });
};

describe('version 18 of the save: push back (#344)', () => {
  it('walls every cell held but the Heart full on a shell that sends husks, and starts her husks afresh', () => {
    const state = tended();
    const loaded = createSaveStore(fakeStorage({ [KEY]: v17(state) })).load()!;
    const held = Object.entries(state.map.cells).filter(([key, c]) => c.side === 'hive' && key !== HEART).map(([key]) => key);
    expect(held.length).toBeGreaterThan(4);
    expect(Object.keys(loaded.walls).sort()).toEqual(held.sort());
    for (const key of held) expect(loaded.walls[key]).toEqual({ wax: 300, scaffolds: 3 });
    expect(loaded.husks).toEqual({ next: 240, flying: [] });
  });

  it('keeps every wall, at wax processing level 0, with no chandlery deployed or lost', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v17(tended()) })).load()!;
    expect(loaded.orders.keep).toBe('all');
    expect(loaded.strength.levels.waxProcessing).toBe(0);
    expect(loaded.hive.deployed.chandlery).toBe(0);
    expect(loaded.hive.buildingsLost.chandlery).toBe(0);
  });

  it('gives no walls on Propylaia, which sends no husks', () => {
    const state = { ...initialState(5, 'propylaia'), walls: {} };
    const loaded = createSaveStore(fakeStorage({ [KEY]: v17(state) })).load()!;
    expect(loaded.walls).toEqual({});
  });

  it('writes at the version now, and round-trips walls, husks in flight and the walls kept exactly', () => {
    const s = tended();
    const state = acted(s, { type: 'setKeep', keep: 2, at: s.clock! });
    const inFlight: GameState = { ...state, husks: { next: 17, flying: [{ target: Object.keys(state.walls)[0]!, left: 5 }] } };
    const text = createSaveStore(fakeStorage()).exportText(inFlight);
    expect(SAVE_VERSION).toBe(18);
    expect(JSON.parse(text).version).toBe(18);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: inFlight });
  });

  it('refuses walls and husks of the wrong shape', () => {
    const fresh = initialState();
    const held = Object.keys(fresh.walls)[0]!;
    const theirs = Object.entries(fresh.map.cells).find(([, c]) => c.side === 'shell')![0];
    const wrong: GameState[] = [
      // More wax than its scaffolds hold, wax below 0, part of a scaffold, a wall on her ground.
      { ...fresh, walls: { [held]: { wax: 301, scaffolds: 3 } } },
      { ...fresh, walls: { [held]: { wax: -1, scaffolds: 3 } } },
      { ...fresh, walls: { [held]: { wax: 0, scaffolds: 1.5 } } },
      { ...fresh, walls: { [theirs]: { wax: 0, scaffolds: 1 } } },
      { ...fresh, husks: { next: Number.NaN, flying: [] } },
      { ...fresh, husks: { next: 10, flying: [{ target: 'nowhere', left: 1 }] } },
      { ...fresh, husks: { next: 10, flying: [{ target: held, left: -1 }] } },
      { ...fresh, orders: { ...fresh.orders, keep: -1 as never } },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 18, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
