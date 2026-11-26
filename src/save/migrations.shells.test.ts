/** Saves across the averse shells (#35): the v16 → v17 migration, and a hive holding shells. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { apply, fallenShells, initialState, nextShell, type GameState } from '../engine/engine';
import { citrinitasState } from '../engine/abyss.test-helper';

/** `state` as a version-16 game held it: its hive laid no shells, so its corners hold ordinary qliphoth at ring 4's resistance. */
const v16 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.hive.shells;
  return JSON.stringify({ ...blob, version: 16 });
};

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

describe('save version 17', () => {
  it('is the version written', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState());
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(17);
    expect(SAVE_VERSION).toBe(17);
  });

  it('loads a fresh version-16 save unchanged', () => {
    expect(load(v16(initialState()))).toEqual(initialState());
  });

  it('loads a version-16 Citrinitas hive with no shells, its cells as they were, until its next swarm lays them', () => {
    const s = citrinitasState();
    const loaded = load(v16(s))!;
    expect(loaded.hive.shells).toEqual({});
    expect(loaded.hive.cells).toEqual(s.hive.cells);
    expect(fallenShells(loaded.hive)).toEqual([]);
    expect(nextShell(loaded.hive)).toBeNull();
    expect(Object.keys(apply(loaded, { type: 'swarm', at: 0 }).hive.shells)).toHaveLength(6);
  });

  it('round-trips a hive’s shells exactly', () => {
    const s = citrinitasState();
    const storage = fakeStorage();
    createSaveStore(storage).save(s);
    expect(createSaveStore(storage).load()).toEqual(s);
  });

  it('is refused when a shell is not a planet’s, or not a cell key', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(citrinitasState()));
    expect(load(JSON.stringify({ ...blob, state: { ...blob.state, hive: { ...blob.state.hive, shells: { Saturn: '4,0' } } } }))).toBeNull();
    expect(load(JSON.stringify({ ...blob, state: { ...blob.state, hive: { ...blob.state.hive, shells: { Moon: 4 } } } }))).toBeNull();
  });
});
