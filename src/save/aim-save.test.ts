import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { front, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { begunAgain, fakeStorage, KEY } from './store.test-helper';

/** `state` as version 22 saved it: the order named `push`, one of three, the rally marker beside it (a one-cell beeline's cell, or none), and the Grimoire's entries under their old names. */
const v22 = (state: GameState, push: string): string => {
  const { aim: _, beeline, ...orders } = state.orders;
  const old = (list: readonly string[]) => list.map((c) => (c === 'Aim' ? 'Push' : c === 'Beeline' ? 'Rally marker' : c));
  const grimoire = { seen: old(state.grimoire.seen), flagged: old(state.grimoire.flagged) };
  return JSON.stringify({ format: 'hive', version: 22, revision: 1, savedAt: 0, state: encode({ ...state, orders: { ...orders, push, rally: beeline?.cells[0] ?? null }, grimoire } as unknown as GameState) });
};

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 23 of the save: the aim (ADR 0025)', () => {
  it('names an older save’s push the aim, its attempt begun again by version 37', () => {
    const state = saved(50);
    for (const push of ['wide', 'deposits', 'heart'] as const) {
      const aimed = acted(state, ...(push === 'wide' ? [] : [{ type: 'setAim', aim: push, at: state.clock! } as const]));
      expect(load(v22(aimed, push)), push).toEqual(begunAgain(aimed));
    }
  });

  it('migrates a save with a rally marker set to the aim it was drawn over, its beeline cleared with the attempt, whatever its push was', () => {
    const state = saved(50);
    const marked = acted(state, { type: 'setBeeline', beeline: [front(state)[0]!], at: state.clock! });
    expect(marked.orders.aim).toBe('beeline');
    for (const push of ['wide', 'deposits', 'heart']) expect(load(v22(marked, push)), push).toEqual(begunAgain(marked));
  });

  it('keeps the Grimoire’s entry read under its new name', () => {
    const state = saved(50);
    const read = acted(state, { type: 'readEntry', concept: 'Aim', at: state.clock! });
    expect(read.grimoire.seen).toContain('Aim');
    expect(load(v22(read, 'wide')).grimoire.seen).toEqual(read.grimoire.seen);
  });

  it('round-trips each aim, and refuses an aim that is none of the four or the old name', () => {
    const state = saved(50);
    const marked = acted(state, { type: 'setBeeline', beeline: [front(state)[0]!], at: state.clock! });
    for (const s of [marked, acted(marked, { type: 'setAim', aim: 'heart', at: state.clock! })]) {
      const store = createSaveStore(fakeStorage());
      expect(store.importText(store.exportText(s))).toEqual({ ok: true, state: s });
    }
    const now = (orders: object): string => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...state, orders } as unknown as GameState) });
    const { aim: _, ...rest } = state.orders;
    expect(createSaveStore(fakeStorage()).importText(now({ ...rest, aim: 'north' })).ok).toBe(false);
    expect(createSaveStore(fakeStorage()).importText(now({ ...rest, push: 'wide' })).ok).toBe(false);
  });
});
