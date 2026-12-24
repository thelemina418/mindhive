import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { advance, demonsOf, initialState, shellOf, type GameState } from '../engine/engine';
import { habited } from '../engine/cadence.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** `state` as version 34 saved it: no demons woken kept. */
function v34(state: GameState): string {
  const { woken: _, ...encoded } = encode(state) as Record<string, unknown>;
  return JSON.stringify({ format: 'hive', version: 34, revision: 1, savedAt: 0, state: encoded });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 35 of the save: the demons the attempt has woken (spec 02, Demons; the review of #459)', () => {
  it('loads a version 34 save with none woken: a demon near the front wakes again from the ground, one it had fallen back from sleeps', () => {
    const state = habited();
    expect(state.woken).toEqual([]);
    expect(load(v34(state))).toEqual(state);
  });

  it('round-trips the demons woken, and refuses one on no cell of the map', () => {
    const s = advance(initialState(5, 'aarab-zaraq'), 1, 'focus');
    const valefor = Object.entries(demonsOf(shellOf(s))).find(([, k]) => k === 'valefor')![0];
    // Woken by hand: the front reaches a Valefor only after hours of play.
    const state: GameState = { ...s, woken: [valefor] };
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(35);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    expect(store.importText(store.exportText({ ...state, woken: ['99,99'] })).ok).toBe(false);
  });
});
