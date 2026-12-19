import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { front, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** `state` as version 22 saved it: the order named `push`, one of three, the marker beside it, and the Grimoire's entry under its old name. */
const v22 = (state: GameState, push: string): string => {
  const { aim: _, ...orders } = state.orders;
  const seen = state.grimoire.seen.map((c) => (c === 'Aim' ? 'Push' : c));
  return JSON.stringify({ format: 'hive', version: 22, revision: 1, savedAt: 0, state: encode({ ...state, orders: { ...orders, push }, grimoire: { ...state.grimoire, seen } } as unknown as GameState) });
};

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 23 of the save: the aim (ADR 0025)', () => {
  it('names an older save’s push the aim, and moves nothing else', () => {
    const state = saved(50);
    for (const push of ['wide', 'deposits', 'heart'] as const) {
      const aimed = acted(state, ...(push === 'wide' ? [] : [{ type: 'setAim', aim: push, at: state.clock! } as const]));
      expect(load(v22(aimed, push)), push).toEqual(aimed);
    }
  });

  it('migrates a save with a rally marker set to an aim of rally, whatever its push was', () => {
    const state = saved(50);
    const marked = acted(state, { type: 'setRally', rally: front(state)[0]!, at: state.clock! });
    expect(marked.orders.aim).toBe('rally');
    for (const push of ['wide', 'deposits', 'heart']) expect(load(v22(marked, push)), push).toEqual(marked);
  });

  it('keeps the Grimoire’s entry read under its new name', () => {
    const state = saved(50);
    const read = acted(state, { type: 'readEntry', concept: 'Aim', at: state.clock! });
    expect(read.grimoire.seen).toContain('Aim');
    expect(load(v22(read, 'wide')).grimoire.seen).toEqual(read.grimoire.seen);
  });

  it('round-trips each aim, and refuses an aim that is none of the four or the old name', () => {
    const state = saved(50);
    const marked = acted(state, { type: 'setRally', rally: front(state)[0]!, at: state.clock! });
    for (const s of [marked, acted(marked, { type: 'setAim', aim: 'heart', at: state.clock! })]) {
      const store = createSaveStore(fakeStorage());
      expect(store.importText(store.exportText(s))).toEqual({ ok: true, state: s });
    }
    const now = (orders: object): string => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...state, orders } as unknown as GameState) });
    const { aim: _, ...rest } = state.orders;
    expect(createSaveStore(fakeStorage()).importText(now({ ...rest, aim: 'north' })).ok).toBe(false);
    expect(createSaveStore(fakeStorage()).importText(now({ ...rest, push: 'wide' })).ok).toBe(false);
  });

  it('writes at the version now', () => {
    expect(SAVE_VERSION).toBe(23);
    expect(JSON.parse(createSaveStore(fakeStorage()).exportText(saved(50))).version).toBe(23);
  });
});
