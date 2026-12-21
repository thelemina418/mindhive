import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { envelopeSeed, SAVE_VERSION } from './migrations';
import { importBuilt } from './built-import';
import { advanceTo, initialState, layOut, NO_TALLY, returnReport, shellById, shortestBeeline, type GameState } from '../engine/engine';
import { acted, focusing, habited } from '../engine/cadence.test-helper';
import { focusingPlaced, saved, savedMore } from '../engine/saved.test-helper';

const MIN = 60_000;
import { begunAgain, BUILT_V30, fakeStorage, KEY, played } from './store.test-helper';
import { LILITH } from '../engine/ground.test-helper';

/** `state` as text saved at the version now, for the shape check alone: a save older than 19 begins its attempt again (#350). */
const now = (state: unknown): string => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state as GameState) });

/** `played` as version 1 saved it: no map, and no hive life. */
const v1 = (savedAt: number, revision: number) => {
  const { map: _, hive: __, ...state } = played;
  return JSON.stringify({ format: 'hive', version: 1, revision, savedAt, state: encode(state) });
};

describe('version 2 of the save: the map', () => {
  it('migrates a version 1 save to a laid-out Lilith, seeded from its envelope, where version 19 begins its attempt again', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v1(1_765_000_000_000, 4) })).load();
    expect(loaded).toEqual(begunAgain({ ...played, map: layOut(envelopeSeed(1_765_000_000_000, 4), LILITH) }));
  });

  it('lays out the same Lilith for the same envelope, and another for another', () => {
    const map = (savedAt: number) => createSaveStore(fakeStorage()).importText(v1(savedAt, 1));
    expect(map(5)).toEqual(map(5));
    expect(map(5)).not.toEqual(map(6));
  });

  it('lays out a fresh Propylaia for a built save, seeded from its envelope, as a new game (#305)', () => {
    const built = JSON.parse(BUILT_V30);
    expect(importBuilt(built).map).toEqual(layOut(envelopeSeed(built.savedAt, built.revision), shellById('propylaia')));
    expect(importBuilt(built).ladder.shell).toBe('propylaia');
  });

  it('round-trips a map exactly, holds included', () => {
    const state = { ...played, map: initialState(99, 'lilith').map };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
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
      const text = now({ ...fresh, map });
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

  it('migrates a version 2 save, its attempt begun again by version 19', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: v2() })).load()).toEqual(begunAgain(played));
  });

  it('round-trips the brood and the carried remainder exactly', () => {
    const state = { ...played, hive: { brood: 61.25, builders: 3, nurses: 2, champions: 1, raising: true, carry: 420, played: 900, gained: 300, lost: null, cellsTaken: 2, cellsLost: 1, fellAt: null, changes: [{ step: 300, won: true }, { step: 640, won: false }], deployed: { nursery: 0, lodge: 0, armoury: 0, comb: 1, chandlery: 0, nectary: 0 }, buildingsLost: { nursery: 0, lodge: 1, armoury: 0, comb: 0, chandlery: 0, nectary: 0 }, tally: NO_TALLY, reliquaries: [], sworn: 2 } };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a hive life of the wrong shape', () => {
    const ok = { played: 0, gained: null, lost: null, cellsTaken: 0, cellsLost: 0, fellAt: null };
    const wrong = [
      { brood: -1, carry: 0, ...ok },
      { brood: 20, carry: 1000, ...ok },
      { brood: 20, carry: 0.5, ...ok },
      { brood: Number.NaN, carry: 0, ...ok },
      { brood: 20, carry: 0, played: 1.5, gained: null, lost: null, cellsTaken: 0, cellsLost: 0, fellAt: null },
      { brood: 20, carry: 0, ...ok, cellsTaken: -1 },
      { brood: 20, carry: 0, ...ok, cellsLost: 0.5 },
      { brood: 20, carry: 0, ...ok, fellAt: 1 },
      { brood: 20, carry: 0, ...ok, played: 10, gained: 11 },
      { brood: 20, carry: 0, ...ok, played: 10, lost: -1 },
    ];
    for (const hive of wrong) {
      const text = now({ ...initialState(), hive });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 5 of the save: the return report', () => {
  /** `state` as version 4 saved it: no counts of ground taken and lost, no fall, and no start kept for its session or report. */
  const v4 = (state: GameState) => {
    const { cellsTaken: _, cellsLost: __, fellAt: ___, ...hive } = state.hive;
    const { from: ____, ...session } = state.session;
    const report = state.report && (({ from: _____, ...r }) => r)(state.report);
    return JSON.stringify({ format: 'hive', version: 4, revision: 1, savedAt: 0, state: encode({ ...state, hive, session, report }) });
  };

  it('keeps a report as its header and the breather it banked, and a session under way with no start', () => {
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(returnReport(createSaveStore(fakeStorage({ [KEY]: v4(ended) })).load()!).map((l) => l.kind)).toEqual(['header', 'banked']);
    expect(createSaveStore(fakeStorage({ [KEY]: v4(played) })).load()!.session.from).toBeNull();
  });

  it('round-trips a report with its start exactly', () => {
    const state = { ...acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }) };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a report start of the wrong shape', () => {
    const state = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    const report = { ...state.report!, from: { ...state.report!.from!, honey: 5 } };
    const text = now({ ...state, report });
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
  });
});

describe('version 6 of the save: the Grimoire', () => {
  /** `state` as version 5 saved it: no Grimoire. */
  const v5 = (state: GameState) => {
    const { grimoire: _, ...rest } = state;
    return JSON.stringify({ format: 'hive', version: 5, revision: 1, savedAt: 0, state: encode(rest) });
  };

  it('migrates a version 5 save to nothing read and nothing flagged', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: v5(played) })).load()).toEqual(begunAgain({ ...played, grimoire: { seen: [], flagged: [] } }));
  });

  it('round-trips the entries read and the concepts flagged exactly', () => {
    const state = { ...played, grimoire: { seen: ['Heart', 'Stall'], flagged: ['Stall'] } } as const;
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a Grimoire of the wrong shape', () => {
    const wrong = [{ seen: ['Tree'], flagged: [] }, { seen: [], flagged: ['Heart'] }, { seen: 'Heart', flagged: [] }, { seen: [] }];
    for (const grimoire of wrong) {
      const text = now({ ...played, grimoire });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 7 of the save: the orders', () => {
  it('round-trips the orders, the beeline and the soldier brood exactly', () => {
    const state = acted(
      advanceTo(focusing(50), 50 * MIN),
      { type: 'endFocus', at: 50 * MIN },
      { type: 'dismiss', at: 50 * MIN },
      { type: 'setCastes', soldiers: 70, at: 50 * MIN },
      { type: 'setAim', aim: 'heart', at: 50 * MIN },
    );
    const lined = acted(state, { type: 'setBeeline', beeline: shortestBeeline(state, '9,0'), at: 50 * MIN });
    const text = createSaveStore(fakeStorage()).exportText(lined);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: lined });
    expect(lined.orders.beeline?.cells.at(-1)).toBe('9,0');
  });

  it('refuses orders or kept castes of the wrong shape, saved at the version now', () => {
    const fresh = initialState();
    const { onlyUsable: _, ...pastUse } = fresh.orders;
    const wrong: GameState[] = [
      { ...fresh, orders: { ...fresh.orders, soldiers: 33 } },
      { ...fresh, orders: { ...fresh.orders, soldiers: 105 } },
      { ...fresh, orders: { ...fresh.orders, aim: 'north' as never } },
      { ...fresh, orders: { ...fresh.orders, beeline: { cells: ['99,99'], was: 'wide' } } },
      { ...fresh, orders: { ...fresh.orders, beeline: { cells: [], was: 'wide' } } },
      { ...fresh, orders: { ...fresh.orders, beeline: { cells: ['2,0', '2,0'], was: 'wide' } } },
      { ...fresh, orders: { ...fresh.orders, beeline: { cells: ['2,0'], was: 'beeline' as never } } },
      { ...fresh, orders: { ...fresh.orders, beeline: 7 as never } },
      { ...fresh, orders: pastUse as never },
      { ...fresh, orders: { ...fresh.orders, onlyUsable: 'yes' as never } },
      { ...fresh, orders: { ...fresh.orders, builders: 'some' as never } },
      { ...fresh, orders: { ...fresh.orders, nurses: 1.5 } },
      { ...fresh, orders: { ...fresh.orders, first: 'soldiers' as never } },
      // The build-up order names standing buildings; the training is on or off.
      { ...fresh, orders: { ...fresh.orders, buildUp: ['1,0'] } },
      { ...fresh, orders: { ...fresh.orders, buildUp: 'none' as never } },
      { ...fresh, orders: { ...fresh.orders, train: 1 as never } },
      { ...fresh, hive: { ...fresh.hive, champions: 0.5 } },
      { ...fresh, hive: { ...fresh.hive, raising: 'no' as never } },
      { ...fresh, hive: { ...fresh.hive, builders: -1 } },
      { ...fresh, hive: { ...fresh.hive, builders: 1.5 } },
      { ...fresh, hive: { ...fresh.hive, builders: Number.NaN } },
      // More builders and nurses than the brood's whole bees.
      { ...fresh, hive: { ...fresh.hive, builders: fresh.hive.brood, nurses: 1 } },
    ];
    for (const state of wrong) {
      const text = now(state);
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('buildings on points in the save (spec 04, The tended hive)', () => {
  it('refuses building levels of the wrong shape, saved at the version now', () => {
    const fresh = initialState();
    const wrong: GameState[] = [
      // A building's level runs from 1 to its kind's top, on a building or site.
      { ...fresh, buildings: { '1,0': 'nectary' }, buildingLevels: { '1,0': { level: 2, work: 0 } } },
      { ...fresh, buildings: { '1,0': 'lodge' }, buildingLevels: { '1,0': { level: 0, work: 0 } } },
      { ...fresh, buildings: { '1,0': 'lodge' }, buildingLevels: { '1,0': { level: 2, work: -1 } } },
      { ...fresh, buildingLevels: { '1,0': { level: 1, work: 0 } } },
    ];
    for (const state of wrong) {
      const text = now(state);
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
    const right = { ...fresh, buildings: { '1,0': 'lodge' as const }, buildingLevels: { '1,0': { level: 3, work: 0 } } };
    const text = now(right);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: right });
  });
});

describe('version 7 of the save: the buildings', () => {
  it('round-trips the buildings and the deployments exactly', () => {
    // An armoury stands at once on a new game's point, with a level ordered: in the session it rises a level and trains a champion.
    const state = acted(advanceTo(focusingPlaced(acted(habited(), { type: 'place', kind: 'armoury', cell: '0,1', at: 0 }, { type: 'orderLevel', cell: '0,1', at: 0 }), [], 50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(state.buildings).toEqual({ '0,1': 'armoury' });
    expect(state.buildingLevels['0,1']?.level).toBe(2);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses buildings or deployments of the wrong shape', () => {
    const fresh = initialState();
    const wrong: GameState[] = [
      { ...fresh, buildings: { '99,99': 'lodge' } },
      { ...fresh, buildings: { '1,0': 'tower' as never } },
      // A building stands on held ground, never the Heart.
      { ...fresh, buildings: { '5,0': 'lodge' } },
      { ...fresh, buildings: { '0,0': 'lodge' } },
      { ...fresh, hive: { ...fresh.hive, deployed: { ...fresh.hive.deployed, lodge: -1 } } },
      { ...fresh, hive: { ...fresh.hive, deployed: { lodge: 0 } as never } },
      { ...fresh, hive: { ...fresh.hive, buildingsLost: { ...fresh.hive.buildingsLost, lodge: 0.5 } } },
      { ...fresh, hive: { ...fresh.hive, buildingsLost: undefined as never } },
    ];
    for (const state of wrong) {
      const text = now(state);
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 8 of the save: strength', () => {
  it('round-trips the levels held exactly', () => {
    // 150 minutes saved and 30 more cover levels of every kind.
    const at = 180 * MIN;
    const state = acted(savedMore(saved(150), 30), { type: 'buyLevel', kind: 'foragers', at }, { type: 'buyLevel', kind: 'craft', levels: 2, at }, { type: 'buyLevel', kind: 'stingers', at }, { type: 'buyLevel', kind: 'brood', levels: 3, at });
    expect(state.strength.levels).toEqual({ foragers: 1, craft: 2, stingers: 1, brood: 3, waxProcessing: 0 });
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('round-trips the propolis bought exactly', () => {
    // 150 minutes saved and 90 more, 68 887 honey, cover the first point (60 000).
    const at = 240 * MIN;
    const state = acted(savedMore(saved(150), 90), { type: 'buyPropolis', at });
    expect(state.strength.propolis).toBe(1);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses strength of the wrong shape', () => {
    const fresh = initialState();
    const levels = fresh.strength.levels;
    const wrong: GameState[] = [
      { ...fresh, strength: { ...fresh.strength, levels: { ...levels, stingers: -1 } } },
      { ...fresh, strength: { ...fresh.strength, levels: { ...levels, brood: 0.5 } } },
      { ...fresh, strength: { ...fresh.strength, levels: { brood: 0 } as never } },
      { ...fresh, strength: { ...fresh.strength, propolis: -1 } },
      { ...fresh, strength: { ...fresh.strength, propolis: 1.5 } },
      { ...fresh, strength: undefined as never },
    ];
    for (const state of wrong) {
      const text = now(state);
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
