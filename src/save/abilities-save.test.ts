import { describe, expect, it } from 'vitest';
import { initialState, type GameState } from '../engine/engine';
import { withSecond } from '../engine/ground.test-helper';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';

const load = (state: unknown, version: number): GameState | null => {
  const store = createSaveStore(fakeStorage());
  return store.importText(JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) })).ok ? store.load() : null;
};

/** Two hives, one on Samael with two abilities taken, the one at rest with one. */
const two = (): GameState => {
  const s = withSecond({ ...initialState(3, 'samael'), abilities: ['rams', 'choir'] }, 'gamaliel');
  return { ...s, second: { ...s.second!, hive: { ...s.second!.hive!, abilities: ['foundations'] } } };
};

describe('version 61 of the save: the abilities a hive has taken (#486)', () => {
  it('gives each hive of an older save none, and leaves all else as it was', () => {
    const { abilities: _, second, ...kept } = two();
    const { abilities: __, ...rest } = second!.hive!;
    expect(load({ ...kept, second: { ...second, hive: rest } }, 60)).toEqual({ ...two(), abilities: [], second: { ...second, hive: { ...rest, abilities: [] } } });
  });

  it('round-trips those of both hives exactly', () => {
    expect(load(two(), SAVE_VERSION)).toEqual(two());
  });

  it('refuses one that is no ability, and one taken twice', () => {
    expect(load({ ...two(), abilities: ['warCry'] }, SAVE_VERSION)).toBeNull();
    expect(load({ ...two(), abilities: ['rams', 'rams'] }, SAVE_VERSION)).toBeNull();
  });
});
