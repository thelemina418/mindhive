import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { advanceTo, sessionTicks, strikes, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { saved } from '../engine/saved.test-helper';
import { beforeChanges, fakeStorage, KEY } from './store.test-helper';

/** `state` as version 23 saved it: no cells kept that changed hands. */
const v23 = (state: GameState): string => {
  const { changes: _, ...hive } = state.hive;
  return JSON.stringify({ format: 'hive', version: 23, revision: 1, savedAt: 0, state: encode({ ...state, hive } as unknown as GameState) });
};

/** Propylaia's hive in a focus session, the cell it strikes first left weak, played long enough to take it. */
const playing = (): GameState => {
  const hers = Object.keys(strikes(crafted({}, 60, 'propylaia')))[0]!;
  const begun = acted(acted(crafted({ [hers]: { hold: D(5) } }, 60, 'propylaia'), { type: 'seeOpening', at: 0 }), { type: 'beginFocus', habit: null, minutes: 50, at: 0 });
  return advanceTo(advanceTo(begun, 0), 10 * 60_000);
};

describe('version 24 of the save: the cells that changed hands (the session line’s ticks across a reload)', () => {
  it('gives an older save none kept, and moves nothing else', () => {
    const state = beforeChanges(saved(50));
    expect(createSaveStore(fakeStorage({ [KEY]: v23(state) })).load()).toEqual(state);
  });

  it('keeps a session’s ticks across a save and a load, each where it stood', () => {
    const s = playing();
    const ticks = sessionTicks(s);
    expect(ticks.length).toBeGreaterThan(0);
    const store = createSaveStore(fakeStorage());
    const back = store.importText(store.exportText(s));
    expect(back.ok).toBe(true);
    expect(back.ok && sessionTicks(back.state)).toEqual(ticks);
  });

  it('refuses a change from a step not yet played, or with no way it went', () => {
    const s = saved(50);
    const at = (changes: unknown): string => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...s, hive: { ...s.hive, changes } } as unknown as GameState) });
    expect(createSaveStore(fakeStorage()).importText(at([{ step: s.hive.played + 1, won: true }])).ok).toBe(false);
    expect(createSaveStore(fakeStorage()).importText(at([{ step: 1 }])).ok).toBe(false);
  });

  it('writes at the version now', () => {
    expect(SAVE_VERSION).toBe(24);
    expect(JSON.parse(createSaveStore(fakeStorage()).exportText(saved(50))).version).toBe(24);
  });
});
