import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import type { GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { bought, saved } from '../engine/saved.test-helper';
import { begunAgain, fakeStorage, KEY } from './store.test-helper';

/**
 * A first session played out on Lilith and dismissed, with 1,0 a ×4 deposit
 * (set by hand: no play holds one so soon) and an armoury raised: in tending.
 */
const tended = (): GameState => {
  const s = saved(50);
  return bought({ ...s, map: { ...s.map, cells: { ...s.map.cells, '1,0': { ...s.map.cells['1,0']!, yield: 4 as const } } } }, ['armoury'], s.clock!);
};

/** `state` as version 25 saved it: a comb building on 1,0 and a comb site on 9,0, no `combs`, a strength with its allowance's `points`, and the Allowance entry read. */
function v25(state: GameState): string {
  const { combs: _, ...rest } = state;
  const counts = { nursery: 0, lodge: 0, armoury: 0, chandlery: 0, comb: 1 };
  const old = {
    ...rest,
    buildings: { '1,0': 'comb', '1,-1': 'lodge' },
    sites: { '9,0': 'comb' },
    buildingLevels: { '1,-1': { level: 1, work: 0 } },
    strength: { levels: { foragers: 1, craft: 0, stingers: 0, brood: 0, waxProcessing: 0 }, points: 1 },
    hive: { ...state.hive, deployed: counts, buildingsLost: counts, tally: { ...state.hive.tally, builtUp: counts } },
    grimoire: { ...state.grimoire, seen: ['Heart', 'Allowance'] },
  };
  return JSON.stringify({ format: 'hive', version: 25, revision: 1, savedAt: 0, state: encode(old) });
}

describe('combs in the save (spec 04, Combs)', () => {
  it('loads a version 25 save, whose combs were buildings, its attempt begun again by version 37 and the cut entry dropped', () => {
    const state = tended();
    const loaded = createSaveStore(fakeStorage({ [KEY]: v25(state) })).load()!;
    expect(loaded).toEqual({ ...begunAgain(state), grimoire: { ...state.grimoire, seen: ['Heart'] } });
    expect(loaded.combs).toEqual({});
  });

  it('round-trips combs exactly, on either side’s ground, and refuses one off the map or of no whole level', () => {
    const state = acted(tended(), { type: 'raiseComb', cell: '1,0', at: tended().clock! });
    expect(state.combs).toEqual({ '1,0': 1 });
    const store = createSaveStore(fakeStorage());
    const text = store.exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(store.importText(text)).toEqual({ ok: true, state });
    // Lost, set by hand, with its walls gone with it: the comb stays.
    const { '1,0': _, ...walls } = state.walls;
    const lost = { ...state, walls, map: { ...state.map, cells: { ...state.map.cells, '1,0': { ...state.map.cells['1,0']!, side: 'shell' as const } } } };
    expect(store.importText(store.exportText(lost))).toEqual({ ok: true, state: lost });
    const now = (combs: object): string => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...state, combs }) });
    // A comb on plain ground a save already held is kept (#474).
    expect(store.importText(now({ '0,1': 1 })).ok).toBe(true);
    for (const combs of [{ '1,0': -1 }, { '1,0': 1.5 }, { '99,99': 1 }]) expect(store.importText(now(combs)).ok, JSON.stringify(combs)).toBe(false);
  });
});
