/** Version 63 of the save (ADR 0042; #533): what of the story has been told. */
import { describe, expect, it } from 'vitest';
import { initialState, type GameState } from '../engine/engine';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';

const load = (state: GameState, version: number): GameState | null => {
  const store = createSaveStore(fakeStorage());
  return store.importText(JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state) })).ok ? store.load() : null;
};

/** `s` as version 62 kept it. */
const older = (s: GameState): GameState => {
  const { told: _, ...rest } = s;
  return rest as GameState;
};

describe('version 63', () => {
  it('counts the hollows an older save has freed as told, and no other', () => {
    const s = initialState(5, 'lilith');
    const beaten: GameState = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } };
    expect(load(older(beaten), 62)?.told).toEqual(['propylaia-after']);
    expect(load(older(initialState(5)), 62)?.told).toEqual([]);
  });

  it('keeps what has been told, and turns away what isn’t words', () => {
    const s: GameState = { ...initialState(5), told: ['propylaia-after'] };
    expect(load(s, SAVE_VERSION)?.told).toEqual(['propylaia-after']);
    expect(load({ ...s, told: [3] as unknown as GameState['told'] }, SAVE_VERSION)).toBeNull();
  });
});
