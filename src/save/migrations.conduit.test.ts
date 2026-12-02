/** Saves across spec 13's permanent Conduit (#111): the v25 → v26 migration. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { apply, initialState, reveal, type GameState } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported as version 25 wrote it. */
const v25 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  return JSON.stringify({ ...blob, version: 25 });
};

/** A hive founded after a swarm under version 25's rule: ☿ unsealed, but the Conduit allowance only the Queen level. */
const swarmedV25 = (conduit: number): GameState => {
  const bivouac = apply(reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'], queen: { conduit } }), { type: 'swarm', at: 0 });
  const founded = apply(bivouac, { type: 'found', at: 0 });
  const sigils = conduit > 0 ? { Conduit: conduit } : {};
  return { ...founded, hive: { ...founded.hive, allowance: { ...founded.hive.allowance, sigils } } };
};

describe('the permanent Conduit in a save', () => {
  it('is in version 26 or later, the version written', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState());
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(26);
  });

  it('gives a version-25 player with ☿ unsealed its Conduit at once, on top of the Queen level', () => {
    expect(load(v25(swarmedV25(0)))!.hive.allowance.sigils.Conduit).toBe(1);
    expect(load(v25(swarmedV25(2)))!.hive.allowance.sigils.Conduit).toBe(3);
  });

  it('leaves a version-25 save with ☿ still sealed as it was', () => {
    expect(load(v25(initialState()))).toEqual(initialState());
  });

  it('leaves a version-25 save in the bivouac as it was: founding gives the Conduit', () => {
    const bivouac = apply(reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'] }), { type: 'swarm', at: 0 });
    expect(load(v25(bivouac))).toEqual(bivouac);
  });
});
