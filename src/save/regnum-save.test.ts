import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { type GameState } from '../engine/engine';
import { habited } from '../engine/cadence.test-helper';
import { climbedTo, fallAndSwarm } from '../engine/climb.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** `state` as version 30 saved it: no Regnum's cells. */
function v30(state: GameState): string {
  const { regnum: _, ...rest } = encode(state) as Record<string, unknown>;
  return JSON.stringify({ format: 'hive', version: 30, revision: 1, savedAt: 0, state: rest });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 31 of the save: Regnum\'s cells (spec 06, Virtues; #448)', () => {
  it('loads a version 30 save with its attempt begun on no Regnum cell, everything earned kept', () => {
    const state = habited();
    const loaded = load(v30(state));
    expect(loaded).toEqual(state);
  });

  it('round-trips the cells Regnum began the attempt on, and refuses a cell off the map', () => {
    const state = fallAndSwarm(climbedTo('lilith'));
    expect(state.regnum).toHaveLength(1);
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(31);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    expect(store.importText(store.exportText({ ...state, regnum: ['99,99'] })).ok).toBe(false);
  });
});
