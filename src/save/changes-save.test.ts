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

});

/** `state` as version 24 saved it: each change kept with no cell. */
const v24 = (state: GameState): string => {
  const hive = { ...state.hive, changes: state.hive.changes.map(({ step, won }) => ({ step, won })) };
  return JSON.stringify({ format: 'hive', version: 24, revision: 1, savedAt: 0, state: encode({ ...state, hive } as unknown as GameState) });
};

describe('version 25 of the save: each change keeps its cell, for a tick to point to it (#400)', () => {
  it('records the cell of each change as play takes it, and keeps it across a save and a load', () => {
    const s = playing();
    const ticks = sessionTicks(s);
    expect(ticks.length).toBeGreaterThan(0);
    for (const t of ticks) expect(s.map.cells[t.cell!]?.side).toBe(t.won ? 'hive' : 'shell');
    const store = createSaveStore(fakeStorage());
    const back = store.importText(store.exportText(s));
    expect(back.ok && back.state.hive.changes).toEqual(s.hive.changes);
  });

  it('keeps an older save’s changes, with no cell, and moves nothing else', () => {
    const s = playing();
    const loaded = createSaveStore(fakeStorage({ [KEY]: v24(s) })).load()!;
    expect(loaded.hive.changes.map((c) => c.cell)).toEqual(s.hive.changes.map(() => undefined));
    expect(sessionTicks(loaded).map(({ step, won, at }) => ({ step, won, at }))).toEqual(sessionTicks(s).map(({ step, won, at }) => ({ step, won, at })));
    expect({ ...loaded, hive: { ...loaded.hive, changes: s.hive.changes } }).toEqual(s);
  });

  it('refuses a cell kept as anything but text', () => {
    const s = saved(50);
    const at = (changes: unknown): string => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...s, hive: { ...s.hive, changes } } as unknown as GameState) });
    expect(createSaveStore(fakeStorage()).importText(at([{ step: 1, won: true, cell: '0,1' }])).ok).toBe(true);
    expect(createSaveStore(fakeStorage()).importText(at([{ step: 1, won: true, cell: 7 }])).ok).toBe(false);
  });

  it('writes at version 25 or later', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
    expect(JSON.parse(createSaveStore(fakeStorage()).exportText(saved(50))).version).toBe(SAVE_VERSION);
  });
});
