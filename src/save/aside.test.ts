/** A save this build can't read is never lost under a new game (#629). */
import { describe, expect, it } from 'vitest';
import { ASIDE_KEY, createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { initialState } from '../engine/engine';

/** A save from a later build than this one, as a rollback leaves in storage. */
const later = JSON.stringify({ format: 'hive', version: SAVE_VERSION + 1, revision: 7, savedAt: 0, state: { credited: 9e5 } });

describe('a save this build cannot read', () => {
  it.each([['from a later build', later], ['cut short', later.slice(0, 40)]])('%s is set aside whole as the new game is first written', (_, text) => {
    const storage = fakeStorage({ [KEY]: text });
    const store = createSaveStore(storage);
    expect(store.load()).toBeNull();
    expect(storage.getItem(KEY)).toBe(text);
    expect(store.save(initialState())).toBe('saved');
    expect(store.setAside()).toEqual([text]);
    expect(createSaveStore(storage).load()).not.toBeNull();
  });

  it('is written over by nothing while storage has no room to set it aside', () => {
    const storage = fakeStorage({ [KEY]: later });
    let full = true;
    const store = createSaveStore({
      getItem: storage.getItem,
      setItem: (key, value) => {
        if (full && key === ASIDE_KEY) throw new Error('full');
        storage.setItem(key, value);
      },
    });
    store.load();
    expect(store.save(initialState())).toBe('failed');
    expect(storage.getItem(KEY)).toBe(later);
    full = false;
    expect(store.save(initialState())).toBe('saved');
    expect(store.setAside()).toEqual([later]);
  });

  it('is kept beside one set aside before, and the same one once', () => {
    const storage = fakeStorage({ [KEY]: later, [ASIDE_KEY]: JSON.stringify(['before']) });
    for (let i = 0; i < 2; i++) {
      storage.setItem(KEY, later);
      const store = createSaveStore(storage);
      store.load();
      store.save(initialState());
    }
    expect(createSaveStore(storage).setAside()).toEqual(['before', later]);
  });

  it('sets nothing aside where every save is read', () => {
    const storage = fakeStorage();
    const store = createSaveStore(storage);
    store.save(initialState());
    createSaveStore(storage).load();
    expect(store.setAside()).toEqual([]);
    expect(storage.getItem(ASIDE_KEY)).toBeNull();
  });
});
