import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { type GameState } from '../engine/engine';
import { habited } from '../engine/cadence.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** `state` as version 31 saved it: no Teth's soldiers in the hive. */
function v31(state: GameState): string {
  const encoded = encode(state) as Record<string, unknown> & { hive: Record<string, unknown> };
  const { sworn: _, ...hive } = encoded.hive;
  return JSON.stringify({ format: 'hive', version: 31, revision: 1, savedAt: 0, state: { ...encoded, hive } });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 32 of the save: Teth\'s soldiers (spec 06, The paths\' virtues; #449)', () => {
  it('loads a version 31 save with none, everything earned kept', () => {
    const state = habited();
    expect(load(v31(state))).toEqual(state);
  });

  it('round-trips Teth\'s soldiers, and refuses more than the brood', () => {
    const state = { ...habited(), hive: { ...habited().hive, sworn: 3 } };
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(32);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    expect(store.importText(store.exportText({ ...state, hive: { ...state.hive, sworn: state.hive.brood + 5 } })).ok).toBe(false);
  });
});
