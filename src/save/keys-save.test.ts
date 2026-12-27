import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import type { GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

const text = (state: unknown, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });

describe('version 45 of the save: the hive screen’s single keys (spec 02, Keys; #524)', () => {
  it('gives an older save the keys, and leaves all the rest as it was', () => {
    const { keys: _, ...v44 } = saved(50);
    expect(createSaveStore(fakeStorage({ [KEY]: text(v44, 44) })).load()).toEqual(saved(50));
  });

  it('keeps them off across a save and a load', () => {
    const s = saved(50);
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(acted(s, { type: 'setKeys', on: false, at: s.clock! }))).ok).toBe(true);
    expect(store.load()!.keys).toBe(false);
  });

  it('refuses a save whose setting is neither', () => {
    expect(createSaveStore(fakeStorage()).importText(text({ ...saved(50), keys: 'some' }, SAVE_VERSION)).ok).toBe(false);
  });
});

describe('versions 53 and 55 of the save: how far the arms may raise unrest (#563, #580)', () => {
  it('gives an older save no limit, and leaves all the rest as it was', () => {
    const now = saved(50);
    const { limit: _, ...orders } = now.orders;
    const load = (older: object, version: number) => createSaveStore(fakeStorage({ [KEY]: text({ ...now, orders: older }, version) })).load();
    expect(load(orders, 52)).toEqual(now);
    expect(load({ ...orders, halt: false }, 54)).toEqual(now);
    // One that stopped at the thorns still does.
    expect(load({ ...orders, halt: true }, 54)).toEqual({ ...now, orders: { ...now.orders, limit: 'thorns' } });
  });

  it('keeps it across a save and a load, and refuses one that is none of them', () => {
    const s = saved(50);
    const store = createSaveStore(fakeStorage());
    for (const limit of ['thorns', 16, null] as const) {
      expect(store.importText(text({ ...s, orders: { ...s.orders, limit } }, SAVE_VERSION)).ok, String(limit)).toBe(true);
      expect(store.load()!.orders.limit).toBe(limit);
    }
    for (const limit of [true, -1, 1.5, 'yes', undefined]) expect(store.importText(text({ ...s, orders: { ...s.orders, limit } }, SAVE_VERSION)).ok, String(limit)).toBe(false);
  });
});

describe('version 54 of the save: auto-swarm a setting of its own (#577)', () => {
  it('turns it off in an older save, and marks the highest open shell where none was', () => {
    const { autoSwarm: _, ...now } = saved(50);
    const load = (state: object) => createSaveStore(fakeStorage({ [KEY]: text(state, 53) })).load()!;
    expect(load(now)).toEqual({ ...now, autoSwarm: false });
    expect(load({ ...now, mark: 'none' }).mark).toBe('highest');
    expect(load({ ...now, mark: 'lilith' }).mark).toBe('lilith');
  });

  it('keeps it across a save and a load, and refuses one that is neither, or a mark of none', () => {
    const s = saved(50);
    const store = createSaveStore(fakeStorage());
    expect(store.importText(text({ ...s, autoSwarm: true }, SAVE_VERSION)).ok).toBe(true);
    expect(store.load()!.autoSwarm).toBe(true);
    expect(store.importText(text({ ...s, autoSwarm: 'on' }, SAVE_VERSION)).ok).toBe(false);
    expect(store.importText(text({ ...s, mark: 'none' }, SAVE_VERSION)).ok).toBe(false);
  });
});
