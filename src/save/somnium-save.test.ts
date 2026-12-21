import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { climbedTo, defeatsBelow, fallAndSwarm } from '../engine/climb.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** Gamaliel fallen with ☽ at level 3 (3h): Somnium at rank 2, two blessings picked. */
const dreamer = (): GameState => {
  const s = habited();
  const held = { ...s, planetTime: { Moon: 3 * 3600 }, ladder: { ...s.ladder, defeats: defeatsBelow(2) } };
  return acted(held, { type: 'pickBlessing', planet: 'Mars', picked: true, at: 0 }, { type: 'pickBlessing', planet: 'Venus', picked: true, at: 0 });
};

/** `state` as version 30 saved it: no Somnium's pick, and no Regnum's cells. */
function v30(state: GameState): string {
  const { somnium: _, regnum: _r, ...rest } = encode(state) as Record<string, unknown>;
  return JSON.stringify({ format: 'hive', version: 30, revision: 1, savedAt: 0, state: rest });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 31 of the save: Somnium\'s pick and Regnum\'s cells (spec 06, The spheres\' virtues; #448)', () => {
  it('loads a version 30 save with no blessing picked and its attempt begun on no Regnum cell, everything earned kept', () => {
    const state = { ...dreamer(), somnium: [], regnum: [] };
    const loaded = load(v30(state));
    expect(loaded).toEqual(state);
  });

  it('round-trips the blessings picked, in the order picked', () => {
    const state = dreamer();
    expect(state.somnium).toEqual(['Mars', 'Venus']);
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(31);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });

  it('round-trips the cells Regnum began the attempt on, and refuses a cell off the map', () => {
    const state = fallAndSwarm(climbedTo('lilith'));
    expect(state.regnum).toHaveLength(1);
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    expect(store.importText(store.exportText({ ...state, regnum: ['99,99'] })).ok).toBe(false);
  });

  it('refuses a pick that names a planet twice or no planet', () => {
    const store = createSaveStore(fakeStorage());
    for (const somnium of [['Mars', 'Mars'], ['Pluto'], 'Mars']) expect(store.importText(store.exportText({ ...dreamer(), somnium: somnium as never })).ok).toBe(false);
  });
});
