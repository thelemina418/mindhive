import { describe, expect, it } from 'vitest';
import { BUILT_KEY, createSaveStore, SAVE_KEY, SAVE_VERSION } from './store';
import { initialState } from '../engine/engine';
import { BUILT_V19, BUILT_V30, fakeStorage, KEY, played, UNREADABLE } from './store.test-helper';

describe('the save store', () => {
  it('saves under its own key, never the game as built’s (ADR 0017)', () => {
    expect(SAVE_KEY).toBe(KEY);
    expect(BUILT_KEY).toBe('mindhive.save');
  });

  it('round-trips a game exactly, Decimals included', () => {
    const storage = fakeStorage();
    createSaveStore(storage, { now: () => 7 }).save(played);
    const blob = JSON.parse(storage.data.get(KEY)!);
    expect(blob).toMatchObject({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 7 });
    expect(createSaveStore(storage).load()).toEqual(played);
  });

  it('round-trips through export and import', () => {
    const text = createSaveStore(fakeStorage()).exportText(played);
    const result = createSaveStore(fakeStorage()).importText(text);
    expect(result).toEqual({ ok: true, state: played });
  });

  it('loads nothing from empty storage', () => {
    expect(createSaveStore(fakeStorage()).load()).toBeNull();
  });

  for (const [name, text] of Object.entries(UNREADABLE)) {
    it(`loads nothing from, and refuses to import, a save ${name}`, () => {
      expect(createSaveStore(fakeStorage({ [KEY]: text })).load()).toBeNull();
      const storage = fakeStorage();
      expect(createSaveStore(storage).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
      expect(storage.data.size).toBe(0);
    });
  }

  it('writes nothing when only the clock has changed', () => {
    const storage = fakeStorage();
    const store = createSaveStore(storage);
    expect(store.save(played)).toBe('saved');
    expect(store.save({ ...played, clock: played.clock! + 5_000 })).toBe('unchanged');
    expect(JSON.parse(storage.data.get(KEY)!).revision).toBe(1);
  });

  it('refuses to write over a newer revision another store wrote', () => {
    const storage = fakeStorage();
    const older = createSaveStore(storage);
    older.save(played);
    const newer = createSaveStore(storage);
    newer.load();
    newer.save({ ...played, credited: 9_000 });
    const written = storage.data.get(KEY);
    expect(older.save({ ...played, credited: 1 })).toBe('stale');
    expect(older.importText(newer.exportText(played))).toEqual({ ok: false, refusal: 'stale' });
    expect(storage.data.get(KEY)).toBe(written);
  });

  it('reports a write storage refuses as failed, and retries it on the next save', () => {
    let full = true;
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => (full ? (() => { throw new Error('full'); })() : void data.set(k, v)) };
    const store = createSaveStore(storage);
    expect(store.save(played)).toBe('failed');
    full = false;
    expect(store.save(played)).toBe('saved');
  });

  describe('a save of the game as built', () => {
    it('is imported on load when there is no save of the rewrite’s own, and left byte for byte as it was', () => {
      const storage = fakeStorage({ [BUILT_KEY]: BUILT_V30 });
      const loaded = createSaveStore(storage).load();
      expect(loaded?.habits.map((h) => h.name)).toEqual(['Reading', 'Writing', 'Study']);
      expect(storage.data.get(BUILT_KEY)).toBe(BUILT_V30);
      expect(storage.data.has(KEY)).toBe(false);
    });

    it('from v0.1.0 is imported on load too, and left byte for byte as it was (#686)', () => {
      const storage = fakeStorage({ [BUILT_KEY]: BUILT_V19 });
      expect(createSaveStore(storage).load()?.habits.map((h) => h.name)).toEqual(['Reading', 'Writing']);
      expect(storage.data.get(BUILT_KEY)).toBe(BUILT_V19);
    });

    it('is not imported over a save of the rewrite’s own', () => {
      const storage = fakeStorage({ [BUILT_KEY]: BUILT_V30 });
      createSaveStore(storage).save(initialState());
      expect(createSaveStore(storage).load()).toEqual(initialState());
    });

    it('is taken by the import box, written under the rewrite’s key and never the built one', () => {
      const storage = fakeStorage({ [BUILT_KEY]: BUILT_V30 });
      const result = createSaveStore(storage).importText(BUILT_V30);
      expect(result.ok).toBe(true);
      expect(createSaveStore(storage).load()?.credited).toBeCloseTo(492_000);
      expect(storage.data.get(BUILT_KEY)).toBe(BUILT_V30);
    });

    it('from before the first public version is refused as too old, and nothing is written', () => {
      const old = JSON.stringify({ ...JSON.parse(BUILT_V30), version: 18 });
      const storage = fakeStorage({ [BUILT_KEY]: old });
      expect(createSaveStore(storage).load()).toBeNull();
      expect(createSaveStore(storage).importText(old)).toEqual({ ok: false, refusal: 'builtTooOld' });
      expect(storage.data.has(KEY)).toBe(false);
    });
  });
});
