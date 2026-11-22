import { describe, expect, it } from 'vitest';
import { createSaveStore, type SaveStorage } from './store';
import type { Plain } from './shape';
import { advanceTo, apply, canSwarm, cellsWithin, FIRST_SEED, generateHive, initialState, keyOf, remaining, ring, TUNING, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { conquerSanctum } from '../engine/sanctum.test-helper';
import { besideSaturn } from '../engine/saturn.test-helper';

const KEY = 'mindhive.save';

/** An in-memory stand-in for localStorage. */
function fakeStorage(seed: Record<string, string> = {}): SaveStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

/** The Grimoire an old save holding honey loads with: recomputed, so an affordable ♌ Leo brings the Zodiac. */
const HONEY_SHOWN = { appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Zodiac'], seen: [] } as GameState['grimoire'];

/** The Grimoire an old save holding Tide and honey loads with: recomputed, so Tide (and the first hive's locks) have appeared. */
const TIDE_SHOWN = { appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Tide', 'Zodiac'], seen: [] } as GameState['grimoire'];

const played: GameState = {
  ...initialState(),
  honey: D('1.2345678901234567e400'),
  habits: [
    { id: 'h1', name: 'Writing', planet: 'Sun' },
    { id: 'h3', name: 'Reading', planet: 'Moon' },
  ],
  habitCount: 3,
  lastHabit: 'h3',
  planetTime: { Sun: 5400, Moon: 600 },
  session: { mode: 'flow', since: 1_700_000_000_000, habit: 'h3', minutes: 50, trusted: 600, made: D(1200), provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, diverted: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
  clock: 1_700_000_600_000,
  // The running session's honey so far is all this hive has made (the honey held is edited in).
  hiveHoney: D(1200),
  // It holds honey enough for ♌ Leo, so the Zodiac has appeared, as play would have revealed it.
  grimoire: HONEY_SHOWN,
};

/** Mid-flow and hidden, with provisional time held and a report still owed, each holding diversion into the target. */
const owingReport: GameState = {
  ...played,
  credited: 1800,
  visible: false,
  session: { ...played.session, provisional: { awaySeconds: 90, held: D(90), tide: D(27), planets: { Moon: 90 }, diverted: D(22.5) } },
  honesty: { awaySeconds: 300, held: D('3e300'), tide: D('1e299'), planets: { Sun: 300 }, diverted: D('1e280') },
};

/** `owingReport` as a save from before held diversion loads it: none held. */
const owingNoDiversion: GameState = {
  ...owingReport,
  session: { ...owingReport.session, provisional: { ...owingReport.session.provisional, diverted: D(0) } },
  honesty: { ...owingReport.honesty!, diverted: D(0) },
};

/** Trust state with and without an outstanding honesty report. */
const TRUST_STATES: Record<string, GameState> = {
  'no honesty report owed': { ...played, credited: 42 },
  'an honesty report owed': owingReport,
};

/** Stored or imported text that is not a readable save. */
const UNREADABLE: Record<string, string> = {
  'not JSON': '{"version":1,',
  'not an object': '"hello"',
  'missing its state': JSON.stringify({ version: 1, revision: 1, savedAt: 0 }),
  'from an unknown version': JSON.stringify({ version: 99, revision: 1, savedAt: 0, state: {} }),
  'a state of the wrong shape': JSON.stringify({ version: 1, revision: 1, savedAt: 0, state: { honey: 5 } }),
  'a corrupt number': JSON.stringify({
    version: 1,
    revision: 1,
    savedAt: 0,
    state: { honey: { $num: [1, 'x', 2] }, session: { mode: 'tending', since: null } },
  }),
};

describe('save store', () => {
  it('round-trips GameState exactly, Decimals included', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(played);
    expect(createSaveStore(storage).load()).toEqual(played);
  });

  describe('round-trips trust accounting with', () => {
    for (const [name, state] of Object.entries(TRUST_STATES)) {
      it(name, () => {
        const storage = fakeStorage();
        createSaveStore(storage).save(state);
        expect(createSaveStore(storage).load()).toEqual(state);
      });
    }
  });

  it('loads a version-1 blob through the migration chain, taking its clock from savedAt', () => {
    const v1 = JSON.stringify({
      version: 1,
      revision: 3,
      savedAt: 1_700_000_000_000,
      state: {
        honey: { $num: [1, 0, 12480] },
        session: { mode: 'tending', since: null },
        credited: 600,
        visible: true,
        provisional: { awaySeconds: 0, held: { $num: [0, 0, 0] } },
        honesty: { awaySeconds: 120, held: { $num: [1, 0, 120] } },
      },
    });
    const store = createSaveStore(fakeStorage({ [KEY]: v1 }));
    expect(store.load()).toEqual({
      ...initialState(),
      honey: D(12480),
      credited: 600,
      honesty: { awaySeconds: 120, held: D(120), tide: D(0), planets: {}, diverted: D(0) },
      clock: 1_700_000_000_000,
      grimoire: HONEY_SHOWN,
    });
  });

  it('loads a version-1 mid-flow save as ended at its save time, since it has no habit', () => {
    const v1 = JSON.stringify({
      version: 1,
      revision: 1,
      savedAt: 5_000,
      state: {
        honey: { $num: [1, 0, 10] },
        session: { mode: 'flow', since: 0 },
        credited: 2,
        visible: false,
        provisional: { awaySeconds: 3, held: { $num: [1, 0, 3] } },
        honesty: null,
      },
    });
    expect(createSaveStore(fakeStorage({ [KEY]: v1 })).load()).toEqual({
      ...initialState(),
      honey: D(10),
      session: { mode: 'tending', since: 5_000, habit: null, minutes: null, trusted: 0, made: D(0), provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, diverted: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
      credited: 2,
      visible: false,
      clock: 5_000,
    });
  });

  it('round-trips a hive from another seed, with placed glyphs, sanctums, locks and Tide exactly', () => {
    const base = initialState(42);
    const arranged: GameState = {
      ...played,
      seed: 42,
      tide: D('1.5e320'),
      hive: {
        ...base.hive,
        contents: {
          '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
          '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
        },
        allowance: { planets: { Sun: 1, Moon: 1 }, sigils: { Conduit: 1 } },
      },
    };
    const storage = fakeStorage();
    createSaveStore(storage).save(arranged);
    expect(createSaveStore(storage).load()).toEqual(arranged);
  });

  it('round-trips a hive with the ♄ sanctum mapped beyond its radius', () => {
    const { state } = besideSaturn();
    const storage = fakeStorage();
    createSaveStore(storage).save(state);
    expect(createSaveStore(storage).load()).toEqual(state);
  });

  it('loads a hive saved under the old generator unchanged: its sanctum cells and 1e6 resistances kept', () => {
    // Before #58: ☿ on the corner (-2,0) and every ring-2 qliphah at 100 × 10^4.
    const base = initialState();
    const cells = { ...base.hive.cells };
    for (const c of cellsWithin(2)) {
      const k = keyOf(c);
      const cell = cells[k]!;
      if (cell.kind !== 'sealed') continue;
      cells[k] = { ...cell, sanctum: k === '-2,0' ? 'Mercury' : null, resistance: D(ring(c) === 1 ? 1e3 : 1e6) };
    }
    const old: GameState = { ...played, hive: { ...base.hive, cells } };
    const storage = fakeStorage();
    createSaveStore(storage).save(old);
    expect(createSaveStore(storage).load()!.hive).toEqual(old.hive);
  });

  it('round-trips the target, and no target', () => {
    const s = initialState();
    const targeted: GameState = { ...played, hive: { ...s.hive, target: { q: 1, r: -1 } } };
    const storage = fakeStorage();
    createSaveStore(storage).save(targeted);
    expect(createSaveStore(storage).load()!.hive.target).toEqual({ q: 1, r: -1 });
    const untargeted = fakeStorage();
    createSaveStore(untargeted).save({ ...targeted, hive: { ...targeted.hive, target: null } });
    expect(createSaveStore(untargeted).load()!.hive.target).toBeNull();
  });

  it('round-trips absorbed qi and conquered cells', () => {
    const s = initialState();
    const conquering: GameState = {
      ...played,
      absorbed: { '1,-1': D(612.5), '-1,0': D('1e300') },
      hive: { ...s.hive, cells: { ...s.hive.cells, '0,-1': { kind: 'open' } }, target: { q: 1, r: -1 }, conquered: ['0,-1'] },
    };
    const storage = fakeStorage();
    createSaveStore(storage).save(conquering);
    expect(createSaveStore(storage).load()).toEqual(conquering);
  });

  it('round-trips unsealed planets and a session that unsealed one', () => {
    const unsealing: GameState = {
      ...played,
      unsealed: ['Mercury', 'Venus'],
      session: { ...played.session, conquered: ['0,-2'], unsealed: ['Venus'] },
      report: { kind: 'session', at: 2_000, habit: 'h3', planet: 'Moon', credited: 540, honey: D(10), breather: null, conquest: { gained: 0, conquered: ['0,-2'], unsealed: ['Mercury'] } },
    };
    const storage = fakeStorage();
    createSaveStore(storage).save(unsealing);
    expect(createSaveStore(storage).load()).toEqual(unsealing);
  });

  it('round-trips the Conduit allowance ☿ granted, a placed Conduit and its Grimoire entry', () => {
    const s = apply(conquerSanctum('Mercury'), { type: 'placeSigil', sigil: 'Conduit', cell: { q: 1, r: 0 }, at: 0 });
    expect(s.hive.allowance.sigils.Conduit).toBe(1);
    expect(s.grimoire.appeared).toContain('Conduit');
    const storage = fakeStorage();
    createSaveStore(storage).save(s);
    expect(createSaveStore(storage).load()).toEqual(s);
  });

  it('loads a version-2 save as the opening hive with zero Tide, keeping its honey and credited time', () => {
    const v2 = JSON.stringify({
      version: 2,
      revision: 4,
      savedAt: 9_000,
      state: {
        honey: { $num: [1, 0, 5000] },
        session: { mode: 'tending', since: 8_000, trusted: 0, provisional: { awaySeconds: 0, held: { $num: [0, 0, 0] } } },
        credited: 3600,
        visible: true,
        honesty: null,
        clock: 9_000,
      },
    });
    expect(createSaveStore(fakeStorage({ [KEY]: v2 })).load()).toEqual({
      ...initialState(),
      honey: D(5000),
      credited: 3600,
      session: { mode: 'tending', since: 8_000, habit: null, minutes: null, trusted: 0, made: D(0), provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, diverted: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
      clock: 9_000,  grimoire: HONEY_SHOWN,
    });
  });

  it('loads a version-3 save with no Tide held in its provisional time or honesty report', () => {
    const v3 = JSON.stringify({
      version: 3,
      revision: 6,
      savedAt: 9_000,
      state: {
        honey: { $num: [1, 0, 5000] },
        tide: { $num: [1, 0, 40] },
        hive: JSON.parse(JSON.stringify(initialState().hive)),
        session: { mode: 'flow', since: 8_000, trusted: 0, provisional: { awaySeconds: 30, held: { $num: [1, 0, 60] } } },
        credited: 3600,
        visible: false,
        honesty: { awaySeconds: 120, held: { $num: [1, 0, 240] } },
        clock: 9_000,
      },
    });
    expect(createSaveStore(fakeStorage({ [KEY]: v3 })).load()).toEqual({
      ...initialState(),
      honey: D(5000),
      tide: D(40),
      // Mid-flow with no habit: ended at its save time (see the version-4 tests).
      session: { mode: 'tending', since: 9_000, habit: null, minutes: null, trusted: 0, made: D(0), provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, diverted: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
      credited: 3600,
      visible: false,
      honesty: { awaySeconds: 120, held: D(240), tide: D(0), planets: {}, diverted: D(0) },
      clock: 9_000,
      grimoire: TIDE_SHOWN,
    });
  });

  describe('a version-4 save', () => {
    const v4 = (session: unknown) =>
      JSON.stringify({
        version: 4,
        revision: 7,
        savedAt: 9_500,
        state: {
          honey: { $num: [1, 0, 5000] },
          tide: { $num: [1, 0, 40] },
          hive: JSON.parse(JSON.stringify(played.hive)),
          session,
          credited: 3600,
          visible: true,
          honesty: { awaySeconds: 120, held: { $num: [1, 0, 240] }, tide: { $num: [1, 0, 12] } },
          clock: 9_000,
        },
      });
    const kept = {
      ...initialState(),
      honey: D(5000),
      tide: D(40),
      credited: 3600,
      honesty: { awaySeconds: 120, held: D(240), tide: D(12), planets: {}, diverted: D(0) },
      clock: 9_000,
      grimoire: TIDE_SHOWN,
    };
    const none = { awaySeconds: 0, held: { $num: [0, 0, 0] }, tide: { $num: [0, 0, 0] } };

    it('loads with no habits, keeping honey, hive, Tide, credited time and its report', () => {
      const tending = { mode: 'tending', since: 8_000, trusted: 0, provisional: none };
      expect(createSaveStore(fakeStorage({ [KEY]: v4(tending) })).load()).toEqual({
        ...kept,
        session: { mode: 'tending', since: 8_000, habit: null, minutes: null, trusted: 0, made: D(0), provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, diverted: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
      });
    });

    it('caught mid-flow is ended at its save time, crediting nothing new', () => {
      const flowing = {
        mode: 'flow',
        since: 1_000,
        trusted: 600,
        provisional: { awaySeconds: 30, held: { $num: [1, 0, 60] }, tide: { $num: [1, 0, 9] } },
      };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v4(flowing) })).load()!;
      expect(loaded).toEqual({
        ...kept,
        session: { mode: 'tending', since: 9_500, habit: null, minutes: null, trusted: 0, made: D(0), provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, diverted: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
      });
      // Time passing after the load credits nothing: the session is over.
      expect(advanceTo(loaded, 3_600_000)).toEqual({ ...loaded, clock: 3_600_000 });
    });
  });

  it('round-trips the session history, the banked breather and the report', () => {
    const ended: GameState = {
      ...played,
      history: [
        { kind: 'session', at: 1_000, habit: 'h1', credited: 3000, honey: D('4.8e310') },
        { kind: 'session', at: 2_000, habit: 'h3', credited: 540, honey: D(10) },
      ],
      banked: 600,
      session: { ...played.session, diverted: D(25.2), conquered: ['1,-1'] },
      report: { kind: 'session', at: 2_000, habit: 'h3', planet: 'Moon', credited: 540, honey: D(10), breather: null, conquest: { gained: 0.25, conquered: ['1,-1'], unsealed: [] } },
    };
    const storage = fakeStorage();
    createSaveStore(storage).save(ended);
    expect(createSaveStore(storage).load()).toEqual(ended);
  });

  describe('a version-5 save', () => {
    const v5 = (session: unknown) =>
      JSON.stringify({
        version: 5,
        revision: 3,
        savedAt: 9_500,
        state: {
          honey: { $num: [1, 0, 5000] },
          tide: { $num: [1, 0, 40] },
          hive: JSON.parse(JSON.stringify(played.hive)),
          session,
          credited: 3600,
          visible: true,
          honesty: null,
          clock: 9_000,
          habits: [{ id: 'h1', name: 'Writing', planet: 'Sun' }],
          habitCount: 1,
          lastHabit: 'h1',
        },
      });
    const none = { awaySeconds: 0, held: { $num: [0, 0, 0] }, tide: { $num: [0, 0, 0] } };

    it('loads with an empty history, no banked breather and no report', () => {
      const tending = { mode: 'tending', since: 8_000, habit: null, minutes: null, trusted: 0, provisional: none };
      expect(createSaveStore(fakeStorage({ [KEY]: v5(tending) })).load()).toEqual({
        ...initialState(),
        honey: D(5000),
        tide: D(40),
        credited: 3600,
        clock: 9_000,
        grimoire: TIDE_SHOWN,
        habits: [{ id: 'h1', name: 'Writing', planet: 'Sun' }],
        habitCount: 1,
        lastHabit: 'h1',
        session: { mode: 'tending', since: 8_000, habit: null, minutes: null, trusted: 0, made: D(0), provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, diverted: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
        history: [],
        banked: null,
        report: null,
      });
    });

    it('caught mid-flow keeps flowing, counting the honey made from the load on', () => {
      const flowing = { mode: 'flow', since: 1_000, habit: 'h1', minutes: 25, trusted: 600, provisional: none };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v5(flowing) })).load()!;
      expect(loaded.session).toEqual({ ...flowing, made: D(0), provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: { Sun: 0 }, diverted: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] });
    });
  });

  it('loads a version-6 save as not paused, mid-flow included', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(played));
    delete blob.state.session.paused;
    delete blob.state.planetTime;
    const loaded = createSaveStore(fakeStorage({ [KEY]: JSON.stringify({ ...blob, version: 6 }) })).load();
    // Planet time starts at zero (v8); the session held no provisional time for any planet.
    expect(loaded).toEqual({ ...played, planetTime: {} });
  });

  describe('a version-7 save', () => {
    const none = { awaySeconds: 0, held: { $num: [0, 0, 0] }, tide: { $num: [0, 0, 0] } };
    const v7 = JSON.stringify({
      version: 7,
      revision: 8,
      savedAt: 9_500,
      state: {
        honey: { $num: [1, 0, 5000] },
        tide: { $num: [1, 0, 40] },
        hive: JSON.parse(JSON.stringify(initialState().hive)),
        session: { mode: 'flow', since: 1_000, habit: 'h2', minutes: 25, trusted: 600, made: { $num: [0, 0, 0] }, provisional: { ...none, awaySeconds: 30 }, paused: false },
        credited: 3600,
        visible: false,
        honesty: { ...none, awaySeconds: 120 },
        clock: 9_000,
        habits: [
          { id: 'h1', name: 'Writing', planet: 'Sun' },
          { id: 'h2', name: 'Reading', planet: 'Moon' },
        ],
        habitCount: 2,
        lastHabit: 'h2',
        report: null,
        history: [],
        banked: null,
      },
    });

    it('loads with zero planet time, its provisional time held for its session habit’s planet', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v7 })).load()!;
      expect(loaded.planetTime).toEqual({});
      expect(loaded.session.provisional).toEqual({ awaySeconds: 30, held: D(0), tide: D(0), planets: { Moon: 30 }, diverted: D(0) });
      // A report already owed cannot tell which planet it was earned on.
      expect(loaded.honesty).toEqual({ awaySeconds: 120, held: D(0), tide: D(0), planets: {}, diverted: D(0) });
    });
  });

  it('loads a version-8 save with no breather running', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(played));
    delete blob.state.breather;
    const loaded = createSaveStore(fakeStorage({ [KEY]: JSON.stringify({ ...blob, version: 8 }) })).load();
    expect(loaded).toEqual(played);
  });

  it('loads a version-9 save with no intentions set', () => {
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(played));
    delete blob.state.intentions;
    const loaded = createSaveStore(fakeStorage({ [KEY]: JSON.stringify({ ...blob, version: 9 }) })).load();
    expect(loaded).toEqual(played);
  });

  it('round-trips the intentions', () => {
    const planning: GameState = { ...played, intentions: { h1: 60 } };
    const storage = fakeStorage();
    createSaveStore(storage).save(planning);
    expect(createSaveStore(storage).load()).toEqual(planning);
  });

  describe('a version-10 save', () => {
    /** `state` exported, then stripped back to version 10: no Grimoire. */
    const v10 = (state: GameState) => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
      delete blob.state.grimoire;
      return JSON.stringify({ ...blob, version: 10 });
    };

    it('loads a fresh game with Heart, Qliphoth, Element lock and Sanctum appeared and nothing seen', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v10(initialState()) })).load()!;
      expect(loaded.grimoire).toEqual({ appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum'], seen: [] });
    });

    it('recomputes its appeared set from the same predicates as play', () => {
      const hive = initialState().hive;
      const routed: GameState = {
        ...played,
        hive: { ...hive, contents: { '1,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } } },
        planetTime: { Sun: 4 * 3600 },
        // A breather taken and run: nothing banked now, but one was.
        history: [{ kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(0) }],
      };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v10(routed) })).load()!;
      expect(loaded.grimoire).toEqual({ appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Sun', 'Route', 'Breather', 'Zodiac', 'Sun 3'], seen: [] });
    });
  });

  describe('a version-11 save', () => {
    /** `state` exported, then put back as version 11 wrote it: level allowance stored in the hive, no entry kinds. */
    const v11 = (state: GameState, allowance: Record<string, number>) => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
      blob.state.hive.allowance.planets = allowance;
      for (const e of blob.state.history) delete e.kind;
      if (blob.state.report) delete blob.state.report.kind;
      return JSON.stringify({ ...blob, version: 11 });
    };

    it('derives its allowance from planet time, not from the stored count', () => {
      // ☉ level 2 (1.5h) was stored as allowance 3; the hive keeps only the opening base.
      const loaded = createSaveStore(fakeStorage({ [KEY]: v11(played, { Sun: 3, Moon: 2 }) })).load()!;
      expect(remaining(loaded, 'Sun')).toBe(3);
      expect(remaining(loaded, 'Moon')).toBe(1);
    });

    it('tags each history entry and the report with its kind', () => {
      const ended: GameState = {
        ...played,
        history: [
          { kind: 'session', at: 3_000, habit: 'h1', credited: 1500, honey: D(10) },
          { kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(0) },
        ],
        report: { kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(0) },
      };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v11(ended, { Sun: 3, Moon: 1 }) })).load()!;
      expect(loaded.history).toEqual(ended.history);
      expect(loaded.report).toEqual(ended.report);
    });
  });

  describe('a version-12 save', () => {
    /** `state` exported, then put back as version 12 wrote it: no seed, swarms, absorbed qi or conquered cells, and the fixed opening ring of plain qliphoth. */
    const v12 = (state: GameState) => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
      delete blob.state.seed;
      delete blob.state.swarms;
      delete blob.state.absorbed;
      delete blob.state.hive.conquered;
      delete blob.state.session.provisional.diverted;
      if (blob.state.honesty) delete blob.state.honesty.diverted;
      delete blob.state.session.diverted;
      delete blob.state.session.conquered;
      delete blob.state.session.unsealed;
      delete blob.state.unsealed;
      if (blob.state.report) delete blob.state.report.conquest;
      const cells: Record<string, unknown> = {};
      for (const c of cellsWithin(5)) {
        const k = keyOf(c);
        cells[k] = ring(c) === 0 ? { kind: 'heart' } : k === '1,0' || k === '2,0' ? { kind: 'open' } : ring(c) <= 2 ? { kind: 'sealed', sanctum: null } : { kind: 'unmapped' };
      }
      blob.state.hive.cells = cells;
      return JSON.stringify({ ...blob, version: 12 });
    };

    it('loads with the first hive generated from the first seed, its glyphs on A and B kept', () => {
      const arranged: GameState = {
        ...played,
        hive: {
          ...initialState().hive,
          contents: { '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' }, '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } },
        },
      };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v12(arranged) })).load()!;
      expect(loaded).toEqual(arranged);
      expect(loaded.seed).toBe(FIRST_SEED);
      expect(loaded.swarms).toBe(0);
      expect(loaded.hive.cells).toEqual(generateHive(FIRST_SEED, 0).cells);
      expect(loaded.absorbed).toEqual({});
      expect(loaded.hive.conquered).toEqual([]);
      expect(loaded.unsealed).toEqual([]);
    });

    it('caught mid-flow with an honesty report owed loads with its trust accounting kept, holding no diversion', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v12(owingReport) })).load()!;
      expect(loaded).toEqual(owingNoDiversion);
    });

    it('with a session report shown loads it with no conquest', () => {
      const report = { kind: 'session', at: 2_000, habit: 'h3', planet: 'Moon', credited: 540, honey: D(10), breather: null, conquest: null } as const;
      const loaded = createSaveStore(fakeStorage({ [KEY]: v12({ ...played, report }) })).load()!;
      expect(loaded.report).toEqual(report);
    });

    it('then round-trips exactly, Decimals included', () => {
      const storage = fakeStorage({ [KEY]: v12(owingReport) });
      const loaded = createSaveStore(storage).load()!;
      createSaveStore(storage).save(loaded);
      expect(createSaveStore(storage).load()).toEqual(owingNoDiversion);
    });
  });

  describe('a version-13 save', () => {
    /** `state` exported, then put back as version 13 wrote it: no sign levels. */
    const v13 = (state: GameState) => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
      delete blob.state.zodiac;
      return JSON.stringify({ ...blob, version: 13 });
    };

    it('fresh, loads with every sign at level 0', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v13(initialState()) })).load()!;
      expect(loaded).toEqual(initialState());
      expect(loaded.zodiac).toEqual({});
    });

    it('caught mid-flow with an honesty report owed, loads with its trust accounting kept and no sign levels', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v13(owingReport) })).load()!;
      expect(loaded).toEqual(owingReport);
      expect(loaded.zodiac).toEqual({});
    });

    it('holding honey enough for ♌ Leo, loads with the Zodiac appeared in the Grimoire', () => {
      const before: GameState = { ...played, grimoire: { appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum'], seen: ['Heart'] } };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v13(before) })).load()!;
      expect(loaded.grimoire).toEqual({ appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Zodiac'], seen: ['Heart'] });
    });

    it('short of honey for any sign, loads without the Zodiac', () => {
      const poor: GameState = { ...initialState(), honey: D(10) };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v13(poor) })).load()!;
      expect(loaded.grimoire.appeared).not.toContain('Zodiac');
    });
  });

  describe('a version-14 save', () => {
    /** `state` exported, then put back as version 14 wrote it: no jelly, no hive honey, no sanctum cells kept. */
    const v14 = (state: GameState) => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
      delete blob.state.royalJelly;
      delete blob.state.queen;
      delete blob.state.hiveHoney;
      delete blob.state.hive.sanctums;
      return JSON.stringify({ ...blob, version: 14 });
    };

    it('fresh, loads with no jelly, nothing bought, no swarms, no hive honey and its sanctums’ cells', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v14(initialState()) })).load()!;
      expect(loaded).toEqual(initialState());
      expect(loaded.royalJelly).toEqual(D(0));
      expect(loaded.queen).toEqual({});
      expect(loaded.swarms).toBe(0);
    });

    it('caught mid-flow with an honesty report owed, counts as hive honey the history’s, the owed report’s trusted part and the session’s so far', () => {
      const history = [
        { kind: 'session', at: 1_000, habit: 'h1', credited: 1500, honey: D(400) },
        { kind: 'breather', at: 2_000, seconds: 300, honey: D(60), released: D(5) },
      ] as const;
      const report = { kind: 'session', at: 3_000, habit: 'h1', planet: 'Sun', credited: 900, honey: D(250), breather: null, conquest: null } as const;
      const owing: GameState = { ...owingReport, history, report };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v14(owing) })).load()!;
      // 400 + 60 settled, 250 trusted in the owed report, 1200 made so far in the running session; the held 3e300 is not made yet.
      expect(loaded).toEqual({ ...owing, hiveHoney: D(400 + 60 + 250 + 1200) });
    });

    it('past ☿ and ♀, keeps the cells of the sanctums it conquered, so a swarm counts them', () => {
      const past = conquerSanctum('Venus', conquerSanctum('Mercury'));
      const loaded = createSaveStore(fakeStorage({ [KEY]: v14(past) })).load()!;
      expect(loaded.hive.sanctums).toEqual(initialState().hive.sanctums);
      expect(loaded).toEqual({ ...past, hiveHoney: loaded.hiveHoney });
      expect(canSwarm(loaded)).toBe(true);
    });
  });

  describe('a version-15 save after swarms', () => {
    const swarmed = (): GameState => {
      const past = conquerSanctum('Venus', conquerSanctum('Mercury'));
      const once = apply(past, { type: 'swarm', at: 5_000_000 });
      const bought = apply(once, { type: 'buyQueen', item: 'multiplier', max: true, at: 5_000_000 });
      return apply({ ...bought, unsealed: ['Mercury', 'Venus'] }, { type: 'swarm', at: 9_000_000 });
    };

    it('round-trips exactly, jelly, Queen levels, swarm count and swarm history included', () => {
      const s = swarmed();
      expect(s.swarms).toBe(2);
      expect(s.queen.multiplier).toBeGreaterThan(0);
      expect(s.history.filter((e) => e.kind === 'swarm')).toHaveLength(2);
      const storage = fakeStorage();
      createSaveStore(storage).save(s);
      expect(createSaveStore(storage).load()).toEqual(s);
    });

    it('cannot be overwritten by a stale tab', () => {
      const storage = fakeStorage();
      createSaveStore(storage).save(initialState());
      const older = createSaveStore(storage);
      const newer = createSaveStore(storage);
      older.load();
      newer.load();
      newer.save(swarmed());
      expect(older.save(initialState())).toBe('stale');
      expect(createSaveStore(storage).load()).toEqual(swarmed());
    });

    it.each([
      ['negative', { kit: -1 }],
      ['fractional', { multiplier: 1.5 }],
      ['beyond its cap', { kit: TUNING.queen.kit.cap! + 1 }],
      ['not a Queen item', { wings: 1 }],
      ['not a record', [1]],
    ])('is rejected with Queen levels %s', (_, queen) => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(swarmed()));
      blob.state.queen = queen;
      expect(createSaveStore(fakeStorage({ [KEY]: JSON.stringify(blob) })).load()).toBeNull();
    });

    it.each([
      ['jelly not a number', (e: Plain) => ({ ...e, jelly: 'lots' })],
      ['a fractional swarm count', (e: Plain) => ({ ...e, swarms: 1.5 })],
      ['no time', ({ at: _, ...e }: Plain) => e],
      ['an unknown kind', (e: Plain) => ({ ...e, kind: 'nap' })],
      ['a session entry with no honey', ({ jelly: _j, swarms: _s, ...e }: Plain) => ({ ...e, kind: 'session', habit: 'h', credited: 3000 })],
    ])('is rejected with a history entry with %s', (_, spoil) => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(swarmed()));
      const i = blob.state.history.findIndex((e: Plain) => e.kind === 'swarm');
      blob.state.history[i] = spoil(blob.state.history[i]);
      expect(createSaveStore(fakeStorage({ [KEY]: JSON.stringify(blob) })).load()).toBeNull();
    });

    it('loads with each swarm entry whole', () => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(swarmed()));
      expect(createSaveStore(fakeStorage({ [KEY]: JSON.stringify(blob) })).load()).toEqual(swarmed());
    });

    it('is rejected with a sanctum cell that is not a cell key', () => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(swarmed()));
      blob.state.hive.sanctums = { Mercury: 3 };
      expect(createSaveStore(fakeStorage({ [KEY]: JSON.stringify(blob) })).load()).toBeNull();
    });
  });

  it('round-trips sign levels exactly', () => {
    const levelled: GameState = { ...played, zodiac: { Leo: 7, Cancer: 3, Gemini: 0 } };
    const storage = fakeStorage();
    createSaveStore(storage).save(levelled);
    expect(createSaveStore(storage).load()).toEqual(levelled);
  });

  describe('rejects a save whose sign levels are', () => {
    const bad: Record<string, unknown> = { negative: { Leo: -1 }, fractional: { Leo: 1.5 }, 'not numbers': { Leo: '3' }, 'not a record': [3] };
    for (const [name, zodiac] of Object.entries(bad)) {
      it(name, () => {
        const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(played));
        blob.state.zodiac = zodiac;
        expect(createSaveStore(fakeStorage({ [KEY]: JSON.stringify(blob) })).load()).toBeNull();
      });
    }
  });

  it('round-trips the Grimoire, its seen entries included', () => {
    const read: GameState = { ...played, grimoire: { appeared: ['Heart', 'Qliphoth', 'Sun', 'Sun 3'], seen: ['Sun', 'Heart'] } };
    const storage = fakeStorage();
    createSaveStore(storage).save(read);
    expect(createSaveStore(storage).load()).toEqual(read);
  });

  it('round-trips a running breather and a breather result in the history', () => {
    const breathing: GameState = {
      ...played,
      session: { ...initialState().session, mode: 'breather', since: 5_000 },
      breather: { length: 720, elapsed: 300, tide: D(1800), released: D(750), made: D('3e300') },
      history: [{ kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(1800) }],
      report: { kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(1800) },
    };
    const storage = fakeStorage();
    createSaveStore(storage).save(breathing);
    expect(createSaveStore(storage).load()).toEqual(breathing);
  });

  it('writes one versioned blob: version, revision, savedAt, state', () => {
    const storage = fakeStorage();
    const store = createSaveStore(storage, { now: () => 42 });
    store.save(played);
    store.save(played);
    const blob = JSON.parse(storage.data.get(KEY)!);
    expect(blob).toMatchObject({ version: 15, revision: 2, savedAt: 42 });
    expect(Object.keys(blob).sort()).toEqual(['revision', 'savedAt', 'state', 'version']);
  });

  it('continues the revision of the save it loaded', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(played);
    const next = createSaveStore(storage);
    next.load();
    next.save(played);
    expect(JSON.parse(storage.data.get(KEY)!).revision).toBe(2);
  });

  describe('starts fresh, and can still save, when the stored save is', () => {
    for (const [name, text] of Object.entries({ absent: undefined, ...UNREADABLE })) {
      it(name, () => {
        const storage = fakeStorage(text === undefined ? {} : { [KEY]: text });
        const store = createSaveStore(storage);
        expect(store.load()).toBeNull();
        store.save(played);
        expect(createSaveStore(storage).load()).toEqual(played);
      });
    }
  });
});

describe('export and import', () => {
  it('exports text that import restores exactly', () => {
    const text = createSaveStore(fakeStorage()).exportText(played);
    const storage = fakeStorage();
    expect(createSaveStore(storage).importText(text)).toEqual({ ok: true, state: played });
    expect(createSaveStore(storage).load()).toEqual(played);
  });

  describe('restores trust accounting with', () => {
    for (const [name, state] of Object.entries(TRUST_STATES)) {
      it(name, () => {
        const text = createSaveStore(fakeStorage()).exportText(state);
        expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
      });
    }
  });

  it('forces its write past a newer save in storage, and becomes the newest', () => {
    const storage = fakeStorage();
    const other = createSaveStore(storage);
    for (let i = 0; i < 5; i++) other.save(initialState());
    const text = createSaveStore(fakeStorage()).exportText(played);

    createSaveStore(storage).importText(text);

    const blob = JSON.parse(storage.data.get(KEY)!);
    expect(blob.revision).toBe(6);
    expect(createSaveStore(storage).load()).toEqual(played);
  });

  describe('rejects malformed text and leaves storage untouched:', () => {
    for (const [name, text] of Object.entries({ empty: '', ...UNREADABLE })) {
      it(name, () => {
        const storage = fakeStorage();
        const store = createSaveStore(storage);
        store.save(played);
        const before = storage.data.get(KEY);
        expect(store.importText(text)).toEqual({ ok: false });
        expect(storage.data.get(KEY)).toBe(before);
      });
    }
  });
});

describe('stale-tab guard', () => {
  /** Two tabs that both loaded the same save from one storage. */
  function twoTabs() {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState());
    const older = createSaveStore(storage);
    const newer = createSaveStore(storage);
    older.load();
    newer.load();
    return { storage, older, newer };
  }

  it('refuses a write from a tab older than the stored save, leaving the blob as it is', () => {
    const { storage, older, newer } = twoTabs();
    newer.save(played);
    const before = storage.data.get(KEY);

    expect(older.save(initialState())).toBe('stale');

    expect(storage.data.get(KEY)).toBe(before);
    expect(older.stale).toBe(true);
    expect(newer.stale).toBe(false);
  });

  describe('always permits the write when the stored save', () => {
    const cases: Record<string, string | undefined> = {
      'is absent': undefined,
      'is unparseable': '{"version":1,',
      'has no revision': JSON.stringify({ version: 1, savedAt: 0, state: {} }),
      'has an unreadable revision': JSON.stringify({ version: 1, revision: 'nine', savedAt: 0, state: {} }),
    };
    for (const [name, text] of Object.entries(cases)) {
      it(name, () => {
        const storage = fakeStorage(text === undefined ? {} : { [KEY]: text });
        const store = createSaveStore(storage);
        expect(store.save(played)).toBe('saved');
        expect(store.stale).toBe(false);
        expect(createSaveStore(storage).load()).toEqual(played);
      });
    }
  });

  it('lets an explicit import force its write past a newer save, and is no longer stale', () => {
    const { storage, older, newer } = twoTabs();
    for (let i = 0; i < 3; i++) newer.save(initialState());
    older.save(initialState());
    expect(older.stale).toBe(true);

    expect(older.importText(createSaveStore(fakeStorage()).exportText(played)).ok).toBe(true);

    expect(older.stale).toBe(false);
    expect(createSaveStore(storage).load()).toEqual(played);
    expect(older.save(played)).toBe('saved');
    expect(newer.save(initialState())).toBe('stale');
  });

  it('does not claim the revision when storage throws on write', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState()); // revision 1
    const flaky = createSaveStore({
      getItem: storage.getItem,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });
    flaky.load();

    expect(flaky.save(played)).toBe('failed');
    expect(flaky.stale).toBe(false);

    // Another tab writes revision 2. Had the failed write claimed 2, the
    // flaky tab would now overwrite it instead of seeing it as newer.
    const other = createSaveStore(storage);
    other.load();
    other.save(initialState());
    expect(flaky.save(played)).toBe('stale');
  });
});
