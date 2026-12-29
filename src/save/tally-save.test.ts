import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { advanceTo, NO_TALLY, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { begunAgainUnsheeted, fakeStorage, KEY } from './store.test-helper';

/** A first session on Lilith played out and dismissed, then a second begun and played 10 minutes: a tally counted, and a start kept with it. */
function midSession(): GameState {
  const s = saved(50);
  const at = s.clock!;
  return advanceTo(acted(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at }), at + 10 * 60_000);
}

/** `state` as version 19 saved it: no tally in the hive or in the session's start. */
const v19 = (state: GameState): string => {
  const { tally: _, ...hive } = state.hive;
  const { tally: __, ...from } = state.session.from!;
  return JSON.stringify({ format: 'hive', version: 19, revision: 1, savedAt: 0, state: encode({ ...state, hive, session: { ...state.session, from } }) });
};

describe('version 20 of the save: the tally (#348)', () => {
  it('counts nothing yet, its attempt begun again by version 37', () => {
    const state = midSession();
    expect(state.hive.tally).not.toEqual(NO_TALLY);
    const loaded = createSaveStore(fakeStorage({ [KEY]: v19(state) })).load()!;
    expect(loaded.hive.tally).toEqual(NO_TALLY);
    expect(loaded).toEqual(begunAgainUnsheeted(state));
  });

  it('writes at the version now, and round-trips a tally exactly', () => {
    const state = midSession();
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a tally of the wrong shape, in the hive or in a start', () => {
    const state = midSession();
    const { husksCame: _, ...short } = state.hive.tally;
    for (const tally of [short, { ...state.hive.tally, made: 12 }, { ...state.hive.tally, waxHoney: 3 }, { ...state.hive.tally, surges: '3' }]) {
      const text = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...state, hive: { ...state.hive, tally } }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
    for (const tally of [short, { ...state.hive.tally, lostTo: { '3,0': -1 } }, { ...state.hive.tally, waxLaid: -2 }]) {
      const text = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...state, session: { ...state.session, from: { ...state.session.from!, tally } } }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
