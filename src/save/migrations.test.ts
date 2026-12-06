import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { envelopeSeed } from './migrations';
import { importBuilt } from './built-import';
import { initialState, layOut } from '../engine/engine';
import { BUILT_V30, fakeStorage, KEY, played } from './store.test-helper';

/** `played` as version 1 saved it: no map, and no hive life. */
const v1 = (savedAt: number, revision: number) => {
  const { map: _, hive: __, ...state } = played;
  return JSON.stringify({ format: 'hive', version: 1, revision, savedAt, state: encode(state) });
};

describe('version 2 of the save: the map', () => {
  it('migrates a version 1 save to a laid-out Lilith, seeded from its envelope', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v1(1_765_000_000_000, 4) })).load();
    expect(loaded).toEqual({ ...played, map: layOut(envelopeSeed(1_765_000_000_000, 4)) });
  });

  it('lays out the same Lilith for the same envelope, and another for another', () => {
    const map = (savedAt: number) => createSaveStore(fakeStorage()).importText(v1(savedAt, 1));
    expect(map(5)).toEqual(map(5));
    expect(map(5)).not.toEqual(map(6));
  });

  it('lays out a fresh Lilith for a built save, seeded from its envelope', () => {
    const built = JSON.parse(BUILT_V30);
    expect(importBuilt(built).map).toEqual(layOut(envelopeSeed(built.savedAt, built.revision)));
  });

  it('round-trips a map exactly, holds included', () => {
    const state = { ...played, map: initialState(99).map };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(4);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a map of the wrong shape', () => {
    const fresh = initialState();
    const bad = [
      { ...fresh.map, seed: 'x' },
      { ...fresh.map, cells: { ...fresh.map.cells, '0,0': { side: 'neither', hold: fresh.map.cells['0,0']!.hold, yield: 1 } } },
      { ...fresh.map, cells: { ...fresh.map.cells, '0,0': { side: 'hive', hold: 100, yield: 1 } } },
      { ...fresh.map, cells: { ...fresh.map.cells, '0,0': { side: 'hive', hold: fresh.map.cells['0,0']!.hold, yield: 3 } } },
    ];
    for (const map of bad) {
      const text = JSON.stringify({ format: 'hive', version: 3, revision: 1, savedAt: 0, state: encode({ ...fresh, map }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 3 of the save: the hive’s life', () => {
  /** `played` with its brood grown, as version 2 saved it: no hive life. */
  const v2 = () => {
    const { hive: _, ...state } = played;
    return JSON.stringify({ format: 'hive', version: 2, revision: 1, savedAt: 0, state: encode(state) });
  };

  it('migrates a version 2 save to a fresh brood of 20 bees', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: v2() })).load()).toEqual({ ...played, hive: initialState().hive });
  });

  it('round-trips the brood and the carried remainder exactly', () => {
    const state = { ...played, hive: { brood: 61.25, carry: 420, played: 900, gained: 300, lost: null } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a hive life of the wrong shape', () => {
    const ok = { played: 0, gained: null, lost: null };
    const wrong = [
      { brood: -1, carry: 0, ...ok },
      { brood: 20, carry: 1000, ...ok },
      { brood: 20, carry: 0.5, ...ok },
      { brood: Number.NaN, carry: 0, ...ok },
      { brood: 20, carry: 0, played: 1.5, gained: null, lost: null },
      { brood: 20, carry: 0, played: 10, gained: 11, lost: null },
      { brood: 20, carry: 0, played: 10, gained: null, lost: -1 },
    ];
    for (const hive of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 4, revision: 1, savedAt: 0, state: encode({ ...initialState(), hive }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 4 of the save: the front’s word', () => {
  it('migrates a version 3 save to nothing played, no ground gained or lost', () => {
    const v3 = JSON.stringify({ format: 'hive', version: 3, revision: 1, savedAt: 0, state: encode({ ...played, hive: { brood: 61.25, carry: 420 } }) });
    expect(createSaveStore(fakeStorage({ [KEY]: v3 })).load()).toEqual({ ...played, hive: { brood: 61.25, carry: 420, played: 0, gained: null, lost: null } });
  });
});
