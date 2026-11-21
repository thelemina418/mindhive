import { describe, expect, it } from 'vitest';
import { createSaveStore, type SaveStorage } from './store';
import { initialState, type GameState } from '../engine/engine';
import { D } from '../num/num';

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

const played: GameState = {
  ...initialState(),
  honey: D('1.2345678901234567e400'),
  session: { mode: 'flow', since: 1_700_000_000_000 },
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

  it('loads a version-1 blob through the migration chain', () => {
    const v1 = JSON.stringify({
      version: 1,
      revision: 3,
      savedAt: 1_700_000_000_000,
      state: { honey: { $num: [1, 0, 12480] }, session: { mode: 'tending', since: null } },
    });
    const store = createSaveStore(fakeStorage({ [KEY]: v1 }));
    expect(store.load()).toEqual({ ...initialState(), honey: D(12480) });
  });

  it('writes one versioned blob: version, revision, savedAt, state', () => {
    const storage = fakeStorage();
    const store = createSaveStore(storage, { now: () => 42 });
    store.save(played);
    store.save(played);
    const blob = JSON.parse(storage.data.get(KEY)!);
    expect(blob).toMatchObject({ version: 1, revision: 2, savedAt: 42 });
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
