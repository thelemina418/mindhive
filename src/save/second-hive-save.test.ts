/** Version 57 of the save: two hives, and auto-swarm gone (#602). */
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { advance, initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { lastHeart, withSecond } from '../engine/ground.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

const text = (state: unknown, version = SAVE_VERSION): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });
const takes = (state: unknown): boolean => createSaveStore(fakeStorage()).importText(text(state)).ok;

/** Gamaliel's hive playing, Lilith's at rest a cell from done. */
const two = (): GameState => withSecond(advance(initialState(3, 'gamaliel'), 120, 'breather'), 'lilith', lastHeart());

describe('version 57 of the save: a second hive (#602)', () => {
  it('opens an older save with one hive and no slot, whatever it had auto-swarm at', () => {
    const now = saved(50);
    const { second: _, ...v56 } = now;
    for (const autoSwarm of [true, false]) expect(createSaveStore(fakeStorage({ [KEY]: text({ ...v56, autoSwarm }, 56) })).load()).toEqual(now);
  });

  it('keeps both hives, the empty slot, and a report of two halves exactly', () => {
    const playing = acted({ ...withSecond(lastHeart(), 'gamaliel'), clock: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
    const over = advance(playing, 60, 'focus');
    expect(over.session.half).toBeDefined();
    for (const state of [two(), { ...saved(50), second: { hive: null, swapsAt: 'last' as const } }, over]) {
      const store = createSaveStore(fakeStorage());
      expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    }
  });

  it('refuses a hive at rest that could not play, or on the other’s shell, or led by its Hero', () => {
    const s = two();
    expect(takes(s)).toBe(true);
    const hive = s.second!.hive!;
    const led = { id: 'warrior' as const, slots: [], uses: {} };
    const wrong: unknown[] = [undefined, {}, { hive }, { hive, swapsAt: 'never' }, { hive: { ...hive, honey: 'much' }, swapsAt: 'fall' }, { hive: { ...hive, map: undefined }, swapsAt: 'fall' }, { hive: { ...hive, shell: 'gamaliel' }, swapsAt: 'fall' }];
    for (const second of wrong) expect(takes({ ...s, second }), JSON.stringify(second)?.slice(0, 60)).toBe(false);
    expect(takes({ ...s, hero: led, second: { hive: { ...hive, hero: led }, swapsAt: 'fall' } })).toBe(false);
  });
});
