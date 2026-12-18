import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { advanceTo, NO_TALLY, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** A first session on Lilith played out and dismissed, then a second begun and played 10 minutes: a tally counted, and a start kept with it. */
function midSession(): GameState {
  const s = saved(50);
  const at = s.clock!;
  return advanceTo(acted(s, { type: 'beginFocus', habit: 'h1', minutes: 25, at }), at + 10 * 60_000);
}

/** `state` as version 18 saved it: no tally in the hive or in the session's start. */
const v18 = (state: GameState): string => {
  const { tally: _, ...hive } = state.hive;
  const { tally: __, ...from } = state.session.from!;
  return JSON.stringify({ format: 'hive', version: 18, revision: 1, savedAt: 0, state: encode({ ...state, hive, session: { ...state.session, from } }) });
};

describe('version 19 of the save: the tally (#348)', () => {
  it('counts nothing yet, in the hive and in the start a session kept', () => {
    const state = midSession();
    expect(state.hive.tally.husksCame).toBeGreaterThan(0);
    const loaded = createSaveStore(fakeStorage({ [KEY]: v18(state) })).load()!;
    expect(loaded.hive.tally).toEqual(NO_TALLY);
    expect(loaded.session.from!.tally).toEqual(NO_TALLY);
    expect({ ...loaded, hive: state.hive, session: state.session }).toEqual(state);
  });

  it('writes at the version now, and round-trips a tally exactly', () => {
    const state = midSession();
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(SAVE_VERSION).toBe(19);
    expect(JSON.parse(text).version).toBe(19);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses a tally of the wrong shape, in the hive or in a start', () => {
    const state = midSession();
    const { husksCame: _, ...short } = state.hive.tally;
    for (const tally of [short, { ...state.hive.tally, made: 12 }, { ...state.hive.tally, scaffoldHoney: D(1), scaffolds: '3' }]) {
      const text = JSON.stringify({ format: 'hive', version: 19, revision: 1, savedAt: 0, state: encode({ ...state, hive: { ...state.hive, tally } }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
    for (const tally of [short, { ...state.hive.tally, lostTo: { '3,0': -1 } }, { ...state.hive.tally, waxLaid: -2 }]) {
      const text = JSON.stringify({ format: 'hive', version: 19, revision: 1, savedAt: 0, state: encode({ ...state, session: { ...state.session, from: { ...state.session.from!, tally } } }) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
