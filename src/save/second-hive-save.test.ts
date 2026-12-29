/** Version 57 of the save: two hives, and auto-swarm gone (#602). */
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { withKeptSlots } from './second-hive-migration';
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
    for (const state of [two(), { ...saved(50), second: { hive: null, swapsAt: 'last' as const, slot: 0 as const } }, over]) {
      const store = createSaveStore(fakeStorage());
      expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    }
  });

  it('refuses a hive at rest that could not play, or on the other’s shell, or led by its Hero', () => {
    const s = two();
    expect(takes(s)).toBe(true);
    const hive = s.second!.hive!;
    const led = { id: 'warrior' as const, slots: [], uses: {} };
    const wrong: unknown[] = [undefined, {}, { hive }, { hive, swapsAt: 'never', slot: 0 }, { hive, swapsAt: 'fall' }, { hive, swapsAt: 'fall', slot: 2 }, { hive: { ...hive, honey: 'much' }, swapsAt: 'fall', slot: 0 }, { hive: { ...hive, map: undefined }, swapsAt: 'fall', slot: 0 }, { hive: { ...hive, shell: 'gamaliel' }, swapsAt: 'fall', slot: 0 }];
    for (const second of wrong) expect(takes({ ...s, second }), JSON.stringify(second)?.slice(0, 60)).toBe(false);
    expect(takes({ ...s, hero: led, second: { hive: { ...hive, hero: led }, swapsAt: 'fall', slot: 0 } })).toBe(false);
  });
});

describe('version 58 of the save: each hive keeps its slot (#611)', () => {
  /** `two()` as version 57 had it. */
  const v57 = () => {
    const s = two();
    const { slot: _, ...second } = s.second!;
    return { ...s, second };
  };

  it('opens a version 57 save, its two hives in slots', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: text(v57(), 57) })).load()).toEqual(two());
  });

  it('puts the two in the Heroes’ order, whichever plays, and one with none last', () => {
    const slot = (plays: string | null, rests: string | null) => {
      const s = v57();
      const led = (id: string | null) => id && { id };
      return (withKeptSlots({ ...s, hero: led(plays), second: { ...s.second, hive: { ...s.second.hive, hero: led(rests) } } }) as GameState).second!.slot;
    };
    expect([slot('warrior', 'matriarch'), slot('matriarch', 'warrior')]).toEqual([0, 1]);
    expect([slot('matriarch', null), slot(null, 'matriarch'), slot(null, null)]).toEqual([0, 1, 0]);
  });
});
