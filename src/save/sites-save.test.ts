import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import type { GameState } from '../engine/engine';
import { saved } from '../engine/saved.test-helper';
import { begunAgainUnsheeted, fakeStorage, KEY } from './store.test-helper';

/** `state` as version 12 saved it: a build plan at its `next` kind, a building standing, and the Build plan's Grimoire entry read. */
const v12 = (state: GameState, next = 1): string => {
  const grimoire = { ...state.grimoire, seen: [...state.grimoire.seen, 'Build plan'] };
  return JSON.stringify({ format: 'hive', version: 12, revision: 1, savedAt: 0, state: encode({ ...state, buildings: { '0,1': 'fort' }, buildPlan: { kinds: ['comb', 'fort', 'comb'], next }, grimoire }) });
};

describe('version 13 of the save: the build plan dropped (spec 04)', () => {
  it('migrates a version 12 save with the plan and its Grimoire entry dropped, its attempt begun again by version 37', () => {
    const state = saved(50);
    const loaded = createSaveStore(fakeStorage({ [KEY]: v12(state, 2) })).load()!;
    expect('buildPlan' in loaded).toBe(false);
    expect(loaded.grimoire.seen).not.toContain('Build plan');
    expect(loaded).toEqual(begunAgainUnsheeted(state));
  });
});
