import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { envelopeSeed } from './envelope-seed';
import { SAVE_VERSION } from './migrations';
import { importBuilt } from './built-import';
import { advanceTo, initialState, layOut, NO_TALLY, returnReport, shellById, shortestBeeline, type GameState } from '../engine/engine';
import { acted, focusing } from '../engine/cadence.test-helper';

const MIN = 60_000;
import { beforePlanets, begunAgainUnsheeted, BUILT_V30, fakeStorage, KEY, played } from './store.test-helper';
import { LILITH } from '../engine/ground.test-helper';

/** `state` as text saved at the version now, for the shape check alone: a save older than 37 begins its attempt again (#475). */
const now = (state: unknown): string => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state as GameState) });

/** `played` as version 1 saved it: no map, and no hive life. */
const v1 = (savedAt: number, revision: number) => {
  const { map: _, hive: __, ...state } = beforePlanets(played);
  return JSON.stringify({ format: 'hive', version: 1, revision, savedAt, state: encode(state) });
};

describe('version 2 of the save: the map', () => {
  it('migrates a version 1 save to a laid-out Lilith, seeded from its envelope, where version 37 begins its attempt again', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v1(1_765_000_000_000, 4) })).load();
    expect(loaded).toEqual(begunAgainUnsheeted({ ...played, map: layOut(envelopeSeed(1_765_000_000_000, 4), LILITH) }));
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
    const { hive: _, ...state } = beforePlanets(played);
    return JSON.stringify({ format: 'hive', version: 2, revision: 1, savedAt: 0, state: encode(state) });
  };

  it('migrates a version 2 save, its attempt begun again by version 37', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: v2() })).load()).toEqual(begunAgainUnsheeted(played));
  });

  it('round-trips the brood and the carried remainder exactly', () => {
    const state = { ...played, hive: { brood: 61.25, trained: { nurses: 2, builders: 3, soldiers: 4, chandlers: 1, melissae: 0, scouts: 0 }, training: { nurses: 0, builders: 0.5, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 }, carry: 420, played: 900, gained: 300, lost: null, cellsTaken: 2, cellsLost: 1, fellAt: null, changes: [{ step: 300, won: true }, { step: 640, won: false }], buildingsLost: { heart: 0, nursery: 0, lodge: 1, armoury: 0, chandlery: 0, shrine: 0 }, tally: NO_TALLY, reliquaries: [], returning: { '1,0': 12.5 } } };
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
    return JSON.stringify({ format: 'hive', version: 4, revision: 1, savedAt: 0, state: encode({ ...beforePlanets({ ...state, session: session as GameState['session'] }), hive, report }) });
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
    const { grimoire: _, ...rest } = beforePlanets(state);
    return JSON.stringify({ format: 'hive', version: 5, revision: 1, savedAt: 0, state: encode(rest) });
  };

  it('migrates a version 5 save to nothing read and nothing flagged', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: v5(played) })).load()).toEqual(begunAgainUnsheeted({ ...played, grimoire: { seen: [], flagged: [] } }));
  });

  it('round-trips the pages read and the things flagged exactly', () => {
    const state = { ...played, grimoire: { seen: ['The map', 'Orders'], flagged: ['Deposit'] } } as const;
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a Grimoire of the wrong shape', () => {
    const wrong = [{ seen: ['Tree'], flagged: [] }, { seen: [], flagged: ['Heart'] }, { seen: 'The map', flagged: [] }, { seen: [] }];
    for (const grimoire of wrong) {
      const text = now({ ...played, grimoire });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 65 of the save: the Grimoire’s pages (#677)', () => {
  it('begins them unread, and keeps the flags of what the state can’t say has been met', () => {
    const v64 = JSON.stringify({ format: 'hive', version: 64, revision: 1, savedAt: 0, state: encode({ ...played, grimoire: { seen: ['Heart', 'Stall'], flagged: ['Stall', 'Deposit', 'Swarm', 'Beeline'] } } as unknown as GameState) });
    expect(createSaveStore(fakeStorage({ [KEY]: v64 })).load()).toEqual({ ...played, grimoire: { seen: [], flagged: ['Deposit', 'Beeline'] } });
  });
});

describe('the orders in the save', () => {
  it('round-trips the orders and the beeline exactly', () => {
    const at = 50 * MIN;
    const state = acted(
      advanceTo(focusing(50), at),
      { type: 'endFocus', at },
      { type: 'dismiss', at },
      { type: 'raise', building: 'armoury', at },
      { type: 'setWant', caste: 'soldiers', want: 2, at },
      { type: 'setQueue', queue: ['soldiers', 'nurses'], at },
      { type: 'setAim', aim: 'heart', at },
    );
    const lined = acted(state, { type: 'setBeeline', beeline: shortestBeeline(state, '9,0'), at });
    const text = createSaveStore(fakeStorage()).exportText(lined);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: lined });
    expect(lined.orders.beeline?.cells.at(-1)).toBe('9,0');
  });

  it('refuses an aim, a beeline or what is wanted of the wrong shape, saved at the version now', () => {
    const { orders, ...fresh } = initialState();
    const wrong = [
      { aim: 'north' },
      { beeline: { cells: ['99,99'], was: 'wide' } },
      { beeline: { cells: [], was: 'wide' } },
      { beeline: { cells: ['2,0', '2,0'], was: 'wide' } },
      { beeline: { cells: ['2,0'], was: 'beeline' } },
      { beeline: 7 },
      { wants: { ...orders.wants, chandlers: 1.5 } },
    ];
    for (const change of wrong) expect(createSaveStore(fakeStorage()).importText(now({ ...fresh, orders: { ...orders, ...change } })), JSON.stringify(change)).toEqual({ ok: false, refusal: 'unreadable' });
  });
});
