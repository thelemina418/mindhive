import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { importBuilt } from './built-import';
import { advanceTo, initialState, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { BUILT_V30, fakeStorage, KEY } from './store.test-helper';

const MIN = 60_000;

/** `state` as version 8 saved it: no ladder. */
const v8 = (state: GameState) => {
  const { ladder: _, ...rest } = state;
  return JSON.stringify({ format: 'hive', version: 8, revision: 1, savedAt: 0, state: encode(rest) });
};

/** A game on `shell` (seed 5, a shape no play reaches yet), focused for 20 minutes and ended. */
const playedOn = (shell: GameState['ladder']['shell']): GameState => {
  const start = acted({ ...habited(), map: initialState(5, shell).map, ladder: { shell } }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
  return acted(advanceTo(start, 20 * MIN), { type: 'endFocus', at: 20 * MIN });
};

describe('version 9 of the save: the ladder', () => {
  it('migrates a version 8 save to attempting Lilith, the rest as it was', () => {
    const ended = playedOn('lilith');
    const loaded = createSaveStore(fakeStorage({ [KEY]: v8(ended) })).load()!;
    expect(loaded.ladder).toEqual({ shell: 'lilith' });
    expect(loaded).toEqual(ended);
  });

  it('round-trips a game on a later shell exactly, its map and the shell attempted', () => {
    const state = playedOn('ghagsheblah');
    expect(Object.keys(state.map.cells)).toHaveLength(27 * 15);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(9);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a shell off the ladder, or a map that is not the shell’s', () => {
    const fresh = initialState();
    const wrong: GameState[] = [
      { ...fresh, ladder: { shell: 'choronzon' as never } },
      { ...fresh, ladder: undefined as never },
      // Lilith's ground is too small for Gha'agsheblah's.
      { ...fresh, ladder: { shell: 'ghagsheblah' } },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 9, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });

  it('starts a built save’s import on Lilith, as before', () => {
    expect(importBuilt(JSON.parse(BUILT_V30)).ladder).toEqual({ shell: 'lilith' });
  });
});
