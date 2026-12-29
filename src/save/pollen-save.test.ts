import { describe, expect, it } from 'vitest';
import { advance, initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { raised, trained, withSecond } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';

const text = (state: unknown, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });

const load = (raw: string): GameState | null => {
  const store = createSaveStore(fakeStorage());
  return store.importText(raw).ok ? store.load() : null;
};

/** Two hives, one on Samael in a session, neither ever with pollen. */
const two = (): GameState => {
  const s = withSecond({ ...initialState(3, 'samael'), clock: 0 }, 'gamaliel');
  return advance(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 }), 60, 'focus');
};

/** `kept`, or anything within it, as version 59 wrote it: no pollen, no Dance floor, no scouts. */
const before = (kept: any): any => {
  if (Array.isArray(kept)) return kept.map(before);
  if (kept === null || typeof kept !== 'object' || Object.getPrototypeOf(kept) !== Object.prototype) return kept;
  return Object.fromEntries(Object.entries(kept).filter(([k]) => k !== 'pollen' && k !== 'dance floor' && k !== 'scouts').map(([k, v]) => [k, before(v)]));
};

describe('version 60 of the save: pollen, the Dance floor and its scouts (#485)', () => {
  it('gives each hive of an older save none, all its scouts wanted, and leaves all else as it was', () => {
    // An attempt on Samael begins with a first level of the Dance floor now, which no older one has.
    const s = raised(two(), { 'dance floor': 0 });
    const was = { ...s, hive: { ...s.hive, training: { ...s.hive.training, scouts: 0 } } };
    expect(load(text(before(was), 59))).toEqual(was);
  });

  it('round-trips the pollen, its counts and the scouts exactly', () => {
    const s = trained(raised(two(), { 'dance floor': 4 }), { scouts: 3 });
    const kept: GameState = { ...s, pollen: D(12.375), hive: { ...s.hive, tally: { ...s.hive.tally, pollen: D(14.5) } } };
    expect(load(text(kept, SAVE_VERSION))).toEqual(kept);
  });

  it('refuses pollen that is no number', () => {
    expect(load(text({ ...two(), pollen: 'much' }, SAVE_VERSION))).toBeNull();
  });
});
