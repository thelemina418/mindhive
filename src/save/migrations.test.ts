import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { envelopeSeed } from './migrations';
import { importBuilt } from './built-import';
import { advanceTo, bees, initialState, layOut, returnReport, type GameState, type ReportStart } from '../engine/engine';
import { acted, focusing } from '../engine/cadence.test-helper';
import { saved } from '../engine/plan-edits.test-helper';

const MIN = 60_000;
import { BUILT_V30, fakeStorage, KEY, played } from './store.test-helper';
import { LILITH } from '../engine/ground.test-helper';

/** `played` as version 1 saved it: no map, and no hive life. */
const v1 = (savedAt: number, revision: number) => {
  const { map: _, hive: __, ...state } = played;
  return JSON.stringify({ format: 'hive', version: 1, revision, savedAt, state: encode(state) });
};

describe('version 2 of the save: the map', () => {
  it('migrates a version 1 save to a laid-out Lilith, seeded from its envelope', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: v1(1_765_000_000_000, 4) })).load();
    expect(loaded).toEqual({ ...played, map: layOut(envelopeSeed(1_765_000_000_000, 4), LILITH) });
  });

  it('lays out the same Lilith for the same envelope, and another for another', () => {
    const map = (savedAt: number) => createSaveStore(fakeStorage()).importText(v1(savedAt, 1));
    expect(map(5)).toEqual(map(5));
    expect(map(5)).not.toEqual(map(6));
  });

  it('lays out a fresh Lilith for a built save, seeded from its envelope', () => {
    const built = JSON.parse(BUILT_V30);
    expect(importBuilt(built).map).toEqual(layOut(envelopeSeed(built.savedAt, built.revision), LILITH));
  });

  it('round-trips a map exactly, holds included', () => {
    const state = { ...played, map: initialState(99).map };
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(11);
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
    const state = { ...played, hive: { brood: 61.25, soldierBrood: 21.35, nurseBrood: 4.5, carry: 420, played: 900, gained: 300, lost: null, cellsTaken: 2, cellsLost: 1, fellAt: null, deployed: { comb: 1, fort: 0, spur: 0, nectary: 0 }, buildingsLost: { comb: 0, fort: 1, spur: 0, nectary: 0 } } };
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
    expect(createSaveStore(fakeStorage({ [KEY]: v3 })).load()).toEqual({ ...played, hive: { brood: 61.25, soldierBrood: 21, nurseBrood: 0, carry: 420, played: 0, gained: null, lost: null, cellsTaken: 0, cellsLost: 0, fellAt: null, deployed: { comb: 0, fort: 0, spur: 0, nectary: 0 }, buildingsLost: { comb: 0, fort: 0, spur: 0, nectary: 0 } } });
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
    // From a new game (seed 0) a 50-minute session takes 31 cells.
    // Version 7 counts nothing deployed before it (spec 04).
    expect(loaded.hive).toEqual({ ...ended.hive, soldierBrood: Math.floor(Math.floor(ended.hive.brood) * 0.35), cellsTaken: 31, cellsLost: 0, fellAt: null, deployed: { comb: 0, fort: 0, spur: 0, nectary: 0 }, buildingsLost: { comb: 0, fort: 0, spur: 0, nectary: 0 } });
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

/** A return report's start as version 6 kept it: no deployments or buildings lost. */
const startV6 = (from: ReportStart | null | undefined) => {
  if (!from) return from;
  const { deployed: _, buildingsLost: __, ...rest } = from;
  return rest;
};

/** `state` as version 6 saved it: no orders, no soldier brood, no buildings, no build plan, and no deployments or losses counted. */
const v6 = (state: GameState) => {
  const { orders: _, buildings: __, buildPlan: ___, ...rest } = state;
  const { soldierBrood: _s, deployed: _d, buildingsLost: _l, ...hive } = state.hive;
  const report = state.report && { ...state.report, from: startV6(state.report.from) };
  const session = { ...state.session, from: startV6(state.session.from) };
  return JSON.stringify({ format: 'hive', version: 6, revision: 1, savedAt: 0, state: encode({ ...rest, hive, report, session }) });
};

describe('version 7 of the save: the orders', () => {
  it('migrates a version 6 save to the default orders, its bees cast as they were', () => {
    // Three minutes: short of the first comb's honey, as a version 6 game never deployed.
    const ended = acted(advanceTo(focusing(50), 3 * MIN), { type: 'endFocus', at: 3 * MIN });
    const loaded = createSaveStore(fakeStorage({ [KEY]: v6(ended) })).load()!;
    expect(loaded.orders).toEqual({ soldiers: 35, nurses: 0, push: 'wide', rally: null });
    // Chunk 03's castes: soldiers the floor of 35% of the whole bees.
    const total = Math.floor(ended.hive.brood);
    expect(bees(loaded)).toEqual({ total, soldiers: Math.floor(total * 0.35), workers: total - Math.floor(total * 0.35), nurses: 0 });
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

describe('version 7 of the save: the buildings', () => {
  it('migrates a version 6 save to the default plan at its first kind, no buildings and nothing deployed', () => {
    const ended = acted(advanceTo(focusing(50), 3 * MIN), { type: 'endFocus', at: 3 * MIN });
    const loaded = createSaveStore(fakeStorage({ [KEY]: v6(ended) })).load()!;
    expect(loaded.buildPlan).toEqual({ kinds: ['comb', 'fort', 'comb'], next: 0 });
    expect(loaded.buildings).toEqual({});
    expect(loaded.hive.deployed).toEqual({ comb: 0, fort: 0, spur: 0, nectary: 0 });
    expect(loaded.hive.buildingsLost).toEqual({ comb: 0, fort: 0, spur: 0, nectary: 0 });
    // The report owed keeps its start, which reads nothing deployed or lost.
    expect(loaded.report).toEqual(ended.report);
    const unlessBees = (s: GameState) => returnReport(s).filter((l) => l.kind !== 'bees');
    expect(unlessBees(loaded)).toEqual(unlessBees(ended));
    // The bees line reads the bees as version 6 counted them, the whole brood: 402.22 → 402. Played on
    // today's castes the same brood is 401, each caste's fraction floored apart (140.78 soldiers → 140,
    // 261.44 workers → 261); the migration casts a whole soldier brood (140), so nothing is floored twice.
    const beesLine = (s: GameState) => returnReport(s).find((l) => l.kind === 'bees');
    expect(Math.floor(ended.hive.brood)).toBe(402);
    expect(beesLine(ended)).toEqual({ kind: 'bees', name: 'Bees', value: '+1', detail: '401' });
    expect(beesLine(loaded)).toEqual({ kind: 'bees', name: 'Bees', value: '+2', detail: '402' });
  });

  it('round-trips the buildings, the plan’s progress and the deployments exactly', () => {
    const state = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(state.hive.deployed.comb).toBe(1);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses buildings, a plan or deployments of the wrong shape', () => {
    const fresh = initialState();
    const plan = fresh.buildPlan;
    const wrong: GameState[] = [
      { ...fresh, buildings: { '99,99': 'comb' } },
      { ...fresh, buildings: { '1,0': 'tower' as never } },
      // A building stands on held ground, never the Heart.
      { ...fresh, buildings: { '5,0': 'comb' } },
      { ...fresh, buildings: { '0,0': 'comb' } },
      { ...fresh, buildPlan: { ...plan, kinds: ['comb', 'tower' as never] } },
      { ...fresh, buildPlan: { ...plan, kinds: Array<'comb'>(9).fill('comb') } },
      { ...fresh, buildPlan: { ...plan, next: 3 } },
      { ...fresh, buildPlan: { ...plan, next: 0.5 } },
      { ...fresh, buildPlan: { kinds: [], next: 1 } },
      { ...fresh, hive: { ...fresh.hive, deployed: { comb: -1, fort: 0, spur: 0, nectary: 0 } } },
      { ...fresh, hive: { ...fresh.hive, deployed: { comb: 0 } as never } },
      { ...fresh, hive: { ...fresh.hive, buildingsLost: { comb: 0, fort: 0.5, spur: 0, nectary: 0 } } },
      { ...fresh, hive: { ...fresh.hive, buildingsLost: undefined as never } },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 7, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});

describe('version 8 of the save: strength', () => {
  /** `state` as version 7 saved it: no strength. */
  const v7 = (state: GameState) => {
    const { strength: _, ...rest } = state;
    return JSON.stringify({ format: 'hive', version: 7, revision: 1, savedAt: 0, state: encode(rest) });
  };

  it('migrates a version 7 save to no levels and no points bought, the rest as it was', () => {
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    const loaded = createSaveStore(fakeStorage({ [KEY]: v7(ended) })).load()!;
    expect(loaded.strength).toEqual({ levels: { brood: 0, stingers: 0, wax: 0 }, points: 0 });
    expect(loaded).toEqual(ended);
    // The report owed reads no strength.
    expect(returnReport(loaded)).toEqual(returnReport(ended));
  });

  it('round-trips the levels held exactly', () => {
    // Two hours saved, 60 131 honey, cover stingers' first two levels (10 000 and 30 000).
    const at = 120 * MIN;
    const state = acted(saved(120), { type: 'buyLevel', kind: 'stingers', at }, { type: 'buyLevel', kind: 'stingers', at });
    expect(state.strength.levels.stingers).toBe(2);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('round-trips the allowance points bought exactly', () => {
    // 130 minutes saved, 68 192 honey, cover the first point (60 000).
    const at = 130 * MIN;
    const state = acted(saved(130), { type: 'buyPoint', at });
    expect(state.strength.points).toBe(1);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses strength of the wrong shape', () => {
    const fresh = initialState();
    const levels = fresh.strength.levels;
    const wrong: GameState[] = [
      { ...fresh, strength: { ...fresh.strength, levels: { ...levels, stingers: -1 } } },
      { ...fresh, strength: { ...fresh.strength, levels: { ...levels, wax: 0.5 } } },
      { ...fresh, strength: { ...fresh.strength, levels: { brood: 0, stingers: 0 } as never } },
      { ...fresh, strength: { ...fresh.strength, points: -1 } },
      { ...fresh, strength: { ...fresh.strength, points: 1.5 } },
      { ...fresh, strength: undefined as never },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 8, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
