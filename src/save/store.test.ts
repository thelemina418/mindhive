import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import type { Plain } from './shape';
import { fakeStorage, HONEY_SHOWN, KEY, owingShown, played, TIDE_SHOWN, TRUST_STATES, UNREADABLE } from './store.test-helper';
import { apply, cellsWithin, initialState, keyOf, ring, TUNING, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { conquerSanctum } from '../engine/sanctum.test-helper';
import { besideSaturn } from '../engine/saturn.test-helper';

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
      honesty: { awaySeconds: 120, held: D(120), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) },
      clock: 1_700_000_000_000,
      grimoire: owingShown(HONEY_SHOWN),
    });
  });

  it('loads a version-1 mid-focus save as ended at its save time, since it has no habit', () => {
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
      session: { mode: 'tending', since: 5_000, habit: null, hour: null, minutes: null, trusted: 0, made: D(0), stone: 0, provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, stretch: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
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
      report: { kind: 'session', at: 2_000, habit: 'h3', hour: 'Moon', planet: 'Moon', credited: 540, honey: D(10), stone: 0, breather: null, conquest: { gained: 0, conquered: ['0,-2'], unsealed: ['Mercury'] } },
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
      session: { mode: 'tending', since: 8_000, habit: null, hour: null, minutes: null, trusted: 0, made: D(0), stone: 0, provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, stretch: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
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
      // Mid-focus with no habit: ended at its save time (see the version-4 tests).
      session: { mode: 'tending', since: 9_000, habit: null, hour: null, minutes: null, trusted: 0, made: D(0), stone: 0, provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, stretch: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
      credited: 3600,
      visible: false,
      honesty: { awaySeconds: 120, held: D(240), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) },
      clock: 9_000,
      grimoire: owingShown(TIDE_SHOWN),
    });
  });

  describe('a save after swarms', () => {
    const swarmed = (): GameState => {
      const past = conquerSanctum('Venus', conquerSanctum('Mercury'));
      const once = apply(past, { type: 'swarm', at: 5_000_000 });
      const bought = apply(once, { type: 'buyQueen', item: 'multiplier', max: true, at: 5_000_000 });
      return apply({ ...apply(bought, { type: 'found', at: 5_000_000 }), unsealed: ['Mercury', 'Venus'] }, { type: 'swarm', at: 9_000_000 });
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
      ['a session entry whose start is not a time', ({ jelly, swarms: _s, ...e }: Plain) => ({ ...e, kind: 'session', habit: null, hour: null, credited: 3000, honey: jelly, start: 'dawn' })],
    ])('is rejected with a history entry with %s', (_, spoil) => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(swarmed()));
      const i = blob.state.history.findIndex((e: Plain) => e.kind === 'swarm');
      blob.state.history[i] = spoil(blob.state.history[i]);
      expect(createSaveStore(fakeStorage({ [KEY]: JSON.stringify(blob) })).load()).toBeNull();
    });

    it('loads a session entry with its start, and one saved before starts were kept', () => {
      const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(swarmed()));
      const swarm = blob.state.history.find((e: Plain) => e.kind === 'swarm');
      const entry = { kind: 'session', at: 9_000, habit: null, hour: null, credited: 6, honey: swarm.jelly };
      blob.state.history.push({ ...entry, start: 3_000 }, entry);
      const loaded = createSaveStore(fakeStorage({ [KEY]: JSON.stringify(blob) })).load();
      expect(loaded?.history.slice(-2).map((e) => (e.kind === 'session' ? e.start : 'not a session'))).toEqual([3_000, undefined]);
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
      breather: { length: 720, elapsed: 300, tide: D(1800), released: D(750), made: D('3e300'), stone: 0 },
      history: [{ kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(1800) }],
      report: { kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(1800), stone: 0 },
    };
    const storage = fakeStorage();
    createSaveStore(storage).save(breathing);
    expect(createSaveStore(storage).load()).toEqual(breathing);
  });

  it('writes one versioned blob: version, revision, savedAt, state', () => {
    const storage = fakeStorage();
    const store = createSaveStore(storage, { now: () => 42 });
    store.save(played);
    store.save({ ...played, credited: 1 });
    const blob = JSON.parse(storage.data.get(KEY)!);
    expect(blob).toMatchObject({ version: SAVE_VERSION, revision: 2, savedAt: 42 });
    expect(Object.keys(blob).sort()).toEqual(['revision', 'savedAt', 'state', 'version']);
  });

  it('continues the revision of the save it loaded', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(played);
    const next = createSaveStore(storage);
    next.load();
    next.save({ ...played, credited: 1 });
    expect(JSON.parse(storage.data.get(KEY)!).revision).toBe(2);
  });

  describe('writes nothing, and keeps the revision, for a state that changed only its clock since it was', () => {
    it('written', () => {
      const storage = fakeStorage();
      const store = createSaveStore(storage);
      store.save(played);
      expect(store.save({ ...played, clock: played.clock! + 10_000 })).toBe('unchanged');
      expect(JSON.parse(storage.data.get(KEY)!).revision).toBe(1);
    });

    it('loaded', () => {
      const storage = fakeStorage();
      createSaveStore(storage).save(played);
      const next = createSaveStore(storage);
      next.load();
      expect(next.save({ ...played, clock: played.clock! + 10_000 })).toBe('unchanged');
      expect(JSON.parse(storage.data.get(KEY)!).revision).toBe(1);
    });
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
