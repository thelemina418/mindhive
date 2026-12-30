import { describe, expect, it } from 'vitest';
import { NO_PROFILE, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';

const text = (state: object, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });

describe('version 66 of the save: the profile (#690)', () => {
  it('gives an older save the first looks and no name, and leaves all else as it was', () => {
    const { profile: _, ...v65 } = saved(50);
    const store = createSaveStore(fakeStorage());
    expect(store.importText(text(v65, 65)).ok).toBe(true);
    expect(store.load()).toEqual({ ...saved(50), profile: NO_PROFILE });
  });

  it('keeps the name and the looks across a save and a load', () => {
    const s = saved(50);
    const named = acted(s, { type: 'setProfile', change: { name: 'Mira ☽', pose: 'tasting', wears: 'leaves', hours: false }, at: s.clock! });
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(named)).ok).toBe(true);
    expect(store.load()!.profile).toEqual({ ...NO_PROFILE, name: 'Mira ☽', pose: 'tasting', wears: 'leaves', hours: false });
  });

  it.each([{ skin: 'blue' }, { name: 'a'.repeat(25) }, { hours: 'yes' }, { ground: 'choronzon' }])('refuses a save with %o', (bad) => {
    expect(createSaveStore(fakeStorage()).importText(text({ ...saved(50), profile: { ...NO_PROFILE, ...bad } }, SAVE_VERSION)).ok).toBe(false);
  });
});
