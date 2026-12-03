import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { fakeStorage, KEY, owingNoDiversion, owingReport, owingShown, played, TIDE_SHOWN } from './store.test-helper';
import { advanceTo, canSwarm, cellsWithin, FIRST_SEED, generateHive, initialState, keyOf, remaining, ring, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { conquerSanctum } from '../engine/sanctum.test-helper';

describe('save store migrates', () => {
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
      honesty: { awaySeconds: 120, held: D(240), tide: D(12), planets: {}, dignity: {}, diverted: D(0), stone: D(0) },
      clock: 9_000,
      // The report owed reveals Away time (spec 11).
      grimoire: owingShown(TIDE_SHOWN),
    };
    const none = { awaySeconds: 0, held: { $num: [0, 0, 0] }, tide: { $num: [0, 0, 0] } };

    it('loads with no habits, keeping honey, hive, Tide, credited time and its report', () => {
      const tending = { mode: 'tending', since: 8_000, trusted: 0, provisional: none };
      expect(createSaveStore(fakeStorage({ [KEY]: v4(tending) })).load()).toEqual({
        ...kept,
        session: { mode: 'tending', since: 8_000, habit: null, hour: null, minutes: null, trusted: 0, made: D(0), stone: 0, provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, stretch: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
      });
    });

    it('caught mid-focus is ended at its save time, crediting nothing new', () => {
      const focusing = {
        mode: 'flow',
        since: 1_000,
        trusted: 600,
        provisional: { awaySeconds: 30, held: { $num: [1, 0, 60] }, tide: { $num: [1, 0, 9] } },
      };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v4(focusing) })).load()!;
      expect(loaded).toEqual({
        ...kept,
        session: { mode: 'tending', since: 9_500, habit: null, hour: null, minutes: null, trusted: 0, made: D(0), stone: 0, provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, stretch: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
      });
      // Time passing after the load credits nothing: the session is over.
      expect(advanceTo(loaded, 3_600_000)).toEqual({ ...loaded, clock: 3_600_000 });
    });
  });

  it('round-trips the session history, the banked breather and the report', () => {
    const ended: GameState = {
      ...played,
      history: [
        { kind: 'session', at: 1_000, habit: 'h1', hour: null, credited: 3000, honey: D('4.8e310') },
        { kind: 'session', at: 2_000, habit: 'h3', hour: null, credited: 540, honey: D(10) },
      ],
      banked: 600,
      session: { ...played.session, diverted: D(25.2), conquered: ['1,-1'] },
      report: { kind: 'session', at: 2_000, habit: 'h3', hour: 'Moon', planet: 'Moon', credited: 540, honey: D(10), stone: 0, breather: null, conquest: { gained: 0.25, conquered: ['1,-1'], unsealed: [] } },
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
        habits: [{ id: 'h1', name: 'Writing', planet: 'Sun', archived: false }],
        habitCount: 1,
        plan: { habit: 'h1', hour: null, length: null },
        // Its habit is on ☉, which holds one like every planet (ADR 0013): no Re-attunement, and ☉ counts as held.
        heldSinceBivouac: ['Sun'],
        session: { mode: 'tending', since: 8_000, habit: null, hour: null, minutes: null, trusted: 0, made: D(0), stone: 0, provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, stretch: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
        history: [],
        banked: null,
        report: null,
      });
    });

    it('caught mid-focus keeps focusing, counting the honey made from the load on', () => {
      const focusing = { mode: 'flow', since: 1_000, habit: 'h1', minutes: 25, trusted: 600, provisional: none };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v5(focusing) })).load()!;
      expect(loaded.session).toEqual({ ...focusing, mode: 'focus', hour: null, made: D(0), stone: 0, provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: { Sun: 0 }, dignity: {}, diverted: D(0), stone: D(0) }, stretch: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] });
    });
  });

  it('loads a version-6 save as not paused, mid-focus included', () => {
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
      expect(loaded.session.provisional).toEqual({ awaySeconds: 30, held: D(0), tide: D(0), planets: { Moon: 30 }, dignity: { Moon: 30 }, diverted: D(0), stone: D(0) });
      // A report already owed cannot tell which planet it was earned on.
      expect(loaded.honesty).toEqual({ awaySeconds: 120, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) });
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
        planetTime: { Sun: 6 * 3600 },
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
      // ☉ level 2 was stored as allowance 3; the hive keeps only the opening base, and 1.5h is now ☉ level 1 (its own table, spec 14).
      const loaded = createSaveStore(fakeStorage({ [KEY]: v11(played, { Sun: 3, Moon: 2 }) })).load()!;
      expect(remaining(loaded, 'Sun')).toBe(2);
      expect(remaining(loaded, 'Moon')).toBe(1);
    });

    it('tags each history entry and the report with its kind', () => {
      const ended: GameState = {
        ...played,
        history: [
          { kind: 'session', at: 3_000, habit: 'h1', hour: 'Mercury', credited: 1500, honey: D(10) },
          { kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(0) },
        ],
        report: { kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(0), stone: 0 },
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

    it('caught mid-focus with an honesty report owed loads with its trust accounting kept, holding no diversion', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v12(owingReport) })).load()!;
      expect(loaded).toEqual(owingNoDiversion);
    });

    it('with a session report shown loads it with no conquest', () => {
      const report = { kind: 'session', at: 2_000, habit: 'h3', hour: 'Moon', planet: 'Moon', credited: 540, honey: D(10), stone: 0, breather: null, conquest: null } as const;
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

    it('caught mid-focus with an honesty report owed, loads with its trust accounting kept and no sign levels', () => {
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

    it('caught mid-focus with an honesty report owed, counts as hive honey the history’s, the owed report’s trusted part and the session’s so far', () => {
      const history = [
        { kind: 'session', at: 1_000, habit: 'h1', hour: 'Mercury', credited: 1500, honey: D(400) },
        { kind: 'breather', at: 2_000, seconds: 300, honey: D(60), released: D(5) },
      ] as const;
      const report = { kind: 'session', at: 3_000, habit: 'h1', hour: 'Mercury', planet: 'Sun', credited: 900, honey: D(250), stone: 0, breather: null, conquest: null } as const;
      const owing: GameState = { ...owingReport, history, report };
      const loaded = createSaveStore(fakeStorage({ [KEY]: v14(owing) })).load()!;
      // 400 + 60 settled, 250 trusted in the owed report, 1200 made so far in the running session; the held 3e300 is not made yet.
      expect(loaded).toEqual({ ...owing, hiveHoney: D(400 + 60 + 250 + 1200) });
    });

    it('past ☿ and ♀, keeps the cells of the sanctums it conquered, so a swarm counts them', () => {
      const past = conquerSanctum('Venus', conquerSanctum('Mercury'));
      const loaded = createSaveStore(fakeStorage({ [KEY]: v14(past) })).load()!;
      expect(loaded.hive.sanctums).toEqual(initialState().hive.sanctums);
      // The blob carries no last-used habit, so v20 sets no plan; nor a record of this hive's focus, so v28 gives it no Dignity.
      expect(loaded).toEqual({ ...past, hiveHoney: loaded.hiveHoney, plan: { habit: null, hour: null, length: null }, dignity: {} });
      expect(canSwarm(loaded)).toBe(true);
    });
  });
});
