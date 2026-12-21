import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { shortestBeeline, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** `state` as version 33 saved it: a rally marker on `marker` (or none) where the beeline is, an aim of `rally` while it aimed at it, and the Grimoire's Beeline entry under its old name. */
function v33(state: GameState, marker: string | null): string {
  const { beeline: _, ...orders } = state.orders;
  const old = (list: readonly string[]) => list.map((c) => (c === 'Beeline' ? 'Rally marker' : c));
  const aim = orders.aim === 'beeline' ? 'rally' : orders.aim;
  const grimoire = { seen: old(state.grimoire.seen), flagged: old(state.grimoire.flagged) };
  return JSON.stringify({ format: 'hive', version: 33, revision: 1, savedAt: 0, state: { ...(encode(state) as object), orders: { ...orders, aim, rally: marker }, grimoire } });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 34 of the save: the beeline in place of the rally marker (spec 04, The beeline; #455)', () => {
  it('reads a rally marker aimed at as a beeline of that one cell, aimed along, drawn over wide', () => {
    const state = acted(habited(), { type: 'setBeeline', beeline: ['2,0'], at: 0 }, { type: 'readEntry', concept: 'Beeline', at: 0 });
    expect(state.orders).toMatchObject({ aim: 'beeline', beeline: { cells: ['2,0'], was: 'wide' } });
    expect(load(v33(state, '2,0'))).toEqual(state);
  });

  it('keeps another aim over a marker it was not aimed at, and a save with no marker keeps its aim', () => {
    const state = acted(habited(), { type: 'setBeeline', beeline: ['2,0'], at: 0 }, { type: 'setAim', aim: 'heart', at: 0 });
    expect(load(v33(state, '2,0')).orders).toMatchObject({ aim: 'heart', beeline: { cells: ['2,0'], was: 'wide' } });
    const plain = acted(habited(), { type: 'setAim', aim: 'deposits', at: 0 });
    expect(load(v33(plain, null))).toEqual(plain);
  });

  it('keeps a marker on any cell of the map, as the marker could be: it acts once the hive stands beside it', () => {
    // 9,0 is deep in Lilith's ground: no beeline drawn now could be that one cell.
    const state = acted(habited(), { type: 'setBeeline', beeline: ['2,0'], at: 0 });
    expect(load(v33(state, '9,0')).orders.beeline).toEqual({ cells: ['9,0'], was: 'wide' });
  });

  it('round-trips a beeline of many cells and the aim it was drawn over', () => {
    const h = habited();
    const state = acted(h, { type: 'setAim', aim: 'heart', at: 0 }, { type: 'setBeeline', beeline: shortestBeeline(h, '9,0'), at: 0 });
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(34);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });
});
