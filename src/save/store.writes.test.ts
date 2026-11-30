import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { fakeStorage, KEY, played, TRUST_STATES, UNREADABLE } from './store.test-helper';
import { initialState } from '../engine/engine';

/** A state that differs from the others made by it: a save never skips it as unchanged. */
const differs = (i: number) => ({ ...initialState(), credited: i + 1 });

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

  it('writes the import as the next revision of the save this tab loaded', () => {
    const storage = fakeStorage();
    const other = createSaveStore(storage);
    for (let i = 0; i < 5; i++) other.save(differs(i));
    const text = createSaveStore(fakeStorage()).exportText(played);

    const store = createSaveStore(storage);
    store.load();
    store.importText(text);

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

  it('refuses an import from a tab older than the stored save, as it refuses a write', () => {
    const { storage, older, newer } = twoTabs();
    newer.save(played);
    const before = storage.data.get(KEY);

    expect(older.importText(createSaveStore(fakeStorage()).exportText(played))).toEqual({ ok: false, stale: true });

    expect(older.stale).toBe(true);
    expect(storage.data.get(KEY)).toBe(before);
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
    other.save(differs(1));
    expect(flaky.save(played)).toBe('stale');
  });
});
