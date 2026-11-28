/** Saves across spec 08's auto-swarm (#55): the v18 → v19 migration, and the setting saved. */
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { initialState, type GameState } from '../engine/engine';
import { D, toNumber } from '../engine/num';
import { citrinitasState } from '../engine/abyss.test-helper';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 18 wrote it: with no auto-swarm setting. */
const v18 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.autoSwarm;
  return JSON.stringify({ ...blob, version: 18 });
};

/** `state` saved and loaded back through a fresh store, or null when the load refuses it. */
const roundTrip = (state: GameState): GameState | null => {
  const storage = fakeStorage();
  createSaveStore(storage).save(state);
  return createSaveStore(storage).load();
};

describe('the auto-swarm setting in a save', () => {
  it('loads a version-18 save with auto-swarm off and no threshold, the Abyss crossed or not', () => {
    for (const s of [initialState(), { ...citrinitasState(), abyssCrossed: true }]) {
      const loaded = load(v18(s))!;
      expect(loaded).not.toBeNull();
      expect(loaded.autoSwarm).toEqual({ on: false, threshold: null });
    }
  });

  it('round-trips, its threshold past e308 included', () => {
    const on = roundTrip({ ...initialState(), autoSwarm: { on: true, threshold: D('1e400') } })!;
    expect(on.autoSwarm.on).toBe(true);
    expect(on.autoSwarm.threshold!.eq(D('1e400'))).toBe(true);
    const off = roundTrip({ ...initialState(), autoSwarm: { on: false, threshold: D(40) } })!;
    expect(off.autoSwarm.on).toBe(false);
    expect(toNumber(off.autoSwarm.threshold!)).toBe(40);
    expect(toNumber(roundTrip({ ...initialState(), autoSwarm: { on: true, threshold: D(0) } })!.autoSwarm.threshold!)).toBe(0);
  });

  it('refuses a save whose threshold is not null or a non-negative whole number, or whose switch is not true or false', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(initialState()));
    for (const autoSwarm of [{ on: false, threshold: 40 }, { on: false, threshold: { $num: [-1, 0, 3] } }, { on: false, threshold: { $num: [1, 0, 2.5] } }, { on: 'yes', threshold: null }, { on: false }, null]) {
      expect(load(JSON.stringify({ ...blob, state: { ...blob.state, autoSwarm } }))).toBeNull();
    }
  });
});
