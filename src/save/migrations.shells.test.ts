/** Saves across the averse shells: v16 → v17 (the planetary shells, #35), v17 → v18 (the zodiacal shells, #45), and a hive holding shells. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { apply, fallenShells, initialState, nextShell, type GameState } from '../engine/engine';
import { citrinitasState } from '../engine/abyss.test-helper';

/** `state` as a version-16 game held it: its hive laid no shells, so its corners hold ordinary qliphoth at ring 4's resistance. */
const v16 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.hive.shells;
  delete blob.state.hive.signShells;
  return JSON.stringify({ ...blob, version: 16 });
};

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

describe('save version 18', () => {
  it('is the version written', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState());
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(18);
    expect(SAVE_VERSION).toBe(18);
  });

  it('loads a version-17 Citrinitas hive with its planetary shells and no zodiacal ones, until its next swarm lays them', () => {
    const s = citrinitasState();
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(s));
    delete blob.state.hive.signShells;
    const loaded = load(JSON.stringify({ ...blob, version: 17 }))!;
    expect(loaded.hive.signShells).toEqual({});
    expect(loaded.hive.shells).toEqual(s.hive.shells);
    expect(loaded.hive.cells).toEqual(s.hive.cells);
    expect(Object.keys(apply(loaded, { type: 'swarm', at: 0 }).hive.signShells)).toHaveLength(12);
  });

  it('drops a version-17 hive’s target on the Supernals sanctum while a planetary shell stands, and keeps any other target (#47)', () => {
    const s = citrinitasState();
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(s));
    delete blob.state.hive.signShells;
    const [q, r] = s.hive.sanctums.Supernals!.split(',').map(Number);
    const targeting = (target: unknown) => JSON.stringify({ ...blob, version: 17, state: { ...blob.state, hive: { ...blob.state.hive, target } } });
    expect(load(targeting({ q, r }))!.hive.target).toBeNull();
    const [mq, mr] = s.hive.shells.Moon!.split(',').map(Number);
    expect(load(targeting({ q: mq, r: mr }))!.hive.target).toEqual({ q: mq, r: mr });
  });

  it('is refused when a zodiacal shell is not a sign’s, or not a cell key', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(citrinitasState()));
    const withShells = (signShells: unknown) => JSON.stringify({ ...blob, state: { ...blob.state, hive: { ...blob.state.hive, signShells } } });
    expect(load(withShells({ Moon: '3,0' }))).toBeNull();
    expect(load(withShells({ Leo: 3 }))).toBeNull();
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
