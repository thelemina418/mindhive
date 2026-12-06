import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { envelopeSeed } from './migrations';
import { importBuilt } from './built-import';
import { advanceTo, bees, initialState, layOut, returnReport, type GameState } from '../engine/engine';
import { acted, focusing } from '../engine/cadence.test-helper';

const MIN = 60_000;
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
    expect(JSON.parse(text).version).toBe(7);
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
    const state = { ...played, hive: { brood: 61.25, soldierBrood: 21.35, carry: 420, played: 900, gained: 300, lost: null, cellsTaken: 2, cellsLost: 1, fellAt: null } };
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
      const text = JSON.stringify({ format: 'hive', version: 6, revision: 1, savedAt: 0, state: encode({ ...initialState(), hive }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 4 of the save: the front’s word', () => {
  it('migrates a version 3 save to nothing played, no ground gained or lost', () => {
    const v3 = JSON.stringify({ format: 'hive', version: 3, revision: 1, savedAt: 0, state: encode({ ...played, hive: { brood: 61.25, carry: 420 } }) });
    expect(createSaveStore(fakeStorage({ [KEY]: v3 })).load()).toEqual({ ...played, hive: { brood: 61.25, soldierBrood: 21, carry: 420, played: 0, gained: null, lost: null, cellsTaken: 0, cellsLost: 0, fellAt: null } });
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

  it('counts the ground beyond the starting ground as taken, none lost, and no fall while Lilith stands', () => {
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    const loaded = createSaveStore(fakeStorage({ [KEY]: v4(ended) })).load()!;
    // From a new game (seed 0) a 50-minute session takes 7 cells.
    expect(loaded.hive).toEqual({ ...ended.hive, soldierBrood: Math.floor(Math.floor(ended.hive.brood) * 0.35), cellsTaken: 7, cellsLost: 0, fellAt: null });
  });

  it('keeps a report as its header and the breather it banked, and a session under way with no start', () => {
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(returnReport(createSaveStore(fakeStorage({ [KEY]: v4(ended) })).load()!).map((l) => l.kind)).toEqual(['header', 'banked']);
    expect(createSaveStore(fakeStorage({ [KEY]: v4(played) })).load()!.session.from).toBeNull();
  });

  it('gives a fallen Lilith the step played as her fall', () => {
    const cells = Object.fromEntries(Object.entries(played.map.cells).map(([k, c]) => [k, { ...c, side: 'hive' as const }]));
    const fallen = { ...played, map: { ...played.map, cells }, hive: { ...played.hive, played: 900 } };
    expect(createSaveStore(fakeStorage({ [KEY]: v4(fallen) })).load()!.hive.fellAt).toBe(900);
  });

  it('round-trips a report with its start exactly', () => {
    const state = { ...acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }) };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a report start of the wrong shape', () => {
    const state = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    const report = { ...state.report!, from: { ...state.report!.from!, honey: 5 } };
    const text = JSON.stringify({ format: 'hive', version: 6, revision: 1, savedAt: 0, state: encode({ ...state, report }) });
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
    expect(createSaveStore(fakeStorage({ [KEY]: v5(played) })).load()).toEqual({ ...played, grimoire: { seen: [], flagged: [] } });
  });

  it('round-trips the entries read and the concepts flagged exactly', () => {
    const state = { ...played, grimoire: { seen: ['Heart', 'Stall'], flagged: ['Stall'] } } as const;
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a Grimoire of the wrong shape', () => {
    const wrong = [{ seen: ['Tree'], flagged: [] }, { seen: [], flagged: ['Heart'] }, { seen: 'Heart', flagged: [] }, { seen: [] }];
    for (const grimoire of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 6, revision: 1, savedAt: 0, state: encode({ ...played, grimoire }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 7 of the save: the orders', () => {
  /** `state` as version 6 saved it: no orders, and no soldier brood. */
  const v6 = (state: GameState) => {
    const { orders: _, ...rest } = state;
    const { soldierBrood: __, ...hive } = state.hive;
    return JSON.stringify({ format: 'hive', version: 6, revision: 1, savedAt: 0, state: encode({ ...rest, hive }) });
  };

  it('migrates a version 6 save to the default orders, its bees cast as they were', () => {
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    const loaded = createSaveStore(fakeStorage({ [KEY]: v6(ended) })).load()!;
    expect(loaded.orders).toEqual({ soldiers: 35, push: 'wide', rally: null });
    // Chunk 03's castes: soldiers the floor of 35% of the whole bees.
    const total = Math.floor(ended.hive.brood);
    expect(bees(loaded)).toEqual({ total, soldiers: Math.floor(total * 0.35), workers: total - Math.floor(total * 0.35) });
    expect({ ...loaded, hive: ended.hive }).toEqual(ended);
  });

  it('round-trips the orders, the rally marker and the soldier brood exactly', () => {
    const state = acted(
      advanceTo(focusing(50), 50 * MIN),
      { type: 'endFocus', at: 50 * MIN },
      { type: 'dismiss', at: 50 * MIN },
      { type: 'setCastes', soldiers: 70, at: 50 * MIN },
      { type: 'setPush', push: 'heart', at: 50 * MIN },
      { type: 'setRally', rally: '5,-2', at: 50 * MIN },
    );
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
    expect(state.orders.rally).toBe('5,-2');
  });

  it('refuses orders or a soldier brood of the wrong shape', () => {
    const fresh = initialState();
    const wrong: GameState[] = [
      { ...fresh, orders: { ...fresh.orders, soldiers: 33 } },
      { ...fresh, orders: { ...fresh.orders, soldiers: 105 } },
      { ...fresh, orders: { ...fresh.orders, push: 'north' as never } },
      { ...fresh, orders: { ...fresh.orders, rally: '99,99' } },
      { ...fresh, orders: { ...fresh.orders, rally: 7 as never } },
      { ...fresh, orders: { soldiers: 35, push: 'wide' } as never },
      { ...fresh, hive: { ...fresh.hive, soldierBrood: -1 } },
      { ...fresh, hive: { ...fresh.hive, soldierBrood: fresh.hive.brood + 1 } },
      { ...fresh, hive: { ...fresh.hive, soldierBrood: Number.NaN } },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 7, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
