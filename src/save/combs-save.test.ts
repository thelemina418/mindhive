import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { propolis, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/**
 * A first session played out on Lilith and dismissed, with 1,0 a ×4 deposit
 * (set by hand: no play holds one so soon), a measure of propolis bought, a
 * lodge standing on 1,-1 and the Propolis entry read: in tending.
 */
const tended = (): GameState => {
  const s = saved(50);
  const at = s.clock!;
  const rich = { ...s, map: { ...s.map, cells: { ...s.map.cells, '1,0': { ...s.map.cells['1,0']!, yield: 4 as const } } } };
  return acted(rich, { type: 'buyPropolis', at }, { type: 'place', kind: 'lodge', cell: '1,-1', at }, { type: 'readEntry', concept: 'Propolis', at });
};

/** The comb's kind added to counts by kind, as version 25 kept them. */
const withComb = (counts: object, comb: number) => ({ ...counts, comb });

/**
 * `state` as version 25 saved it: `combs` as comb buildings and sites
 * (`buildings` and `sites` added), no `combs`, the strength's propolis named
 * `points`, a comb counted by kind, and the Grimoire's entry as `Allowance`.
 */
function v25(state: GameState, buildings: Record<string, string>, sites: Record<string, string> = {}): string {
  const { combs: _, ...rest } = state;
  const { propolis: points, ...strength } = state.strength;
  const old = {
    ...rest,
    buildings: { ...state.buildings, ...buildings },
    sites: { ...state.sites, ...sites },
    strength: { ...strength, points },
    hive: { ...state.hive, deployed: withComb(state.hive.deployed, 1), buildingsLost: withComb(state.hive.buildingsLost, 0), tally: { ...state.hive.tally, builtUp: withComb(state.hive.tally.builtUp, 0) } },
    grimoire: { ...state.grimoire, seen: state.grimoire.seen.map((c) => (c === 'Propolis' ? 'Allowance' : c)) },
  };
  return JSON.stringify({ format: 'hive', version: 25, revision: 1, savedAt: 0, state: encode(old) });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 26 of the save: combs and propolis (spec 04, Combs and propolis)', () => {
  it('makes a comb building on a deposit that deposit’s comb at level 1, its propolis freed and no workers charged', () => {
    const state = tended();
    const loaded = load(v25(state, { '1,0': 'comb' }));
    expect(loaded.combs).toEqual({ '1,0': 1 });
    expect(loaded.buildings).toEqual({ '1,-1': 'lodge' });
    expect(propolis(loaded)).toEqual({ used: 1, total: 2 });
    expect(loaded.hive.brood).toBe(state.hive.brood);
    expect(loaded).toEqual({ ...state, combs: { '1,0': 1 } });
  });

  it('removes a comb off a deposit, and a comb site, each freeing its propolis', () => {
    // Plain ground at 0,1, and her ground at 9,0.
    const state = tended();
    const loaded = load(v25(state, { '0,1': 'comb' }, { '9,0': 'comb' }));
    expect(loaded.combs).toEqual({});
    expect(loaded.sites).toEqual({});
    expect(loaded).toEqual(state);
  });

  it('keeps the propolis bought, the counts of the other kinds and the Grimoire’s entry read, under their new names', () => {
    const state = tended();
    const loaded = load(v25(state, {}));
    expect(loaded.strength.propolis).toBe(1);
    expect(loaded.hive.deployed).toEqual(state.hive.deployed);
    expect(loaded.grimoire.seen).toContain('Propolis');
    expect(loaded.grimoire.seen).not.toContain('Allowance');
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
    // A comb off a deposit may be asleep, ♀'s 2-point talisman gone from its cell (#446).
    expect(store.importText(now({ '0,1': 1 })).ok).toBe(true);
    for (const combs of [{ '1,0': -1 }, { '1,0': 1.5 }, { '99,99': 1 }]) expect(store.importText(now(combs)).ok, JSON.stringify(combs)).toBe(false);
  });
});
