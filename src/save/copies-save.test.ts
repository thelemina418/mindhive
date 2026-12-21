import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { propolis, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** A game with four measures bought by hand and three armouries placed: the third a further copy, holding 2. */
const armouries = (): GameState => {
  const s = habited();
  return acted({ ...s, strength: { ...s.strength, propolis: 4 } }, ...['1,0', '0,1', '3,2'].map((cell) => ({ type: 'place' as const, kind: 'armoury' as const, cell, at: 0 })));
};

/** `state` as version 29 saved it: no propolis held by cell. */
function v29(state: GameState): string {
  const { propolisHeld: _, ...rest } = encode(state) as Record<string, unknown>;
  return JSON.stringify({ format: 'hive', version: 29, revision: 1, savedAt: 0, state: rest });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 30 of the save: the propolis each building was placed for (spec 04, Late buildings; #447)', () => {
  it('loads a version 29 save with every building and site holding its kind’s propolis, as it was placed for', () => {
    const s = habited();
    const state = acted({ ...s, strength: { ...s.strength, propolis: 1 } }, { type: 'place', kind: 'armoury', cell: '1,0', at: 0 }, { type: 'place', kind: 'armoury', cell: '3,2', at: 0 });
    const loaded = load(v29(state));
    expect(loaded.propolisHeld).toEqual({});
    expect(loaded).toEqual({ ...state, propolisHeld: {} });
    expect(propolis(loaded).used).toBe(2);
  });

  it('round-trips a further copy’s propolis', () => {
    const state = armouries();
    expect(state.propolisHeld['3,2']).toBe(2);
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(31);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });

  it('refuses propolis held on a cell with nothing on it, or under its kind’s', () => {
    const store = createSaveStore(fakeStorage());
    const state = armouries();
    for (const propolisHeld of [{ '2,0': 1 }, { '1,0': 0 }, { '1,0': 1.5 }]) expect(store.importText(store.exportText({ ...state, propolisHeld })).ok).toBe(false);
  });
});
