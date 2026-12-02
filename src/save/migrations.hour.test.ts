/** Saves across spec 15's Hour (#124, ADR 0012): the v28 → v29 migration. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { initialState, NONE_AWAY, session, type GameState } from '../engine/engine';
import { D } from '../engine/num';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** A state exported, then put back as version 28 wrote it: no Hour anywhere, and held time with no Dignity of its own. */
const v28 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  const s = blob.state;
  delete s.plan.hour;
  delete s.session.hour;
  for (const away of [s.session.provisional, s.session.stretch, s.honesty]) if (away) delete away.dignity;
  for (const e of s.history) if (e.kind === 'session') delete e.hour;
  return JSON.stringify({ ...blob, version: 28 });
};

/** Running ♂ (h1) and Reading ☽ (h2), with a session on each and one with no habit. */
const played = (): GameState => ({
  ...initialState(),
  unsealed: ['Mars'],
  habits: [
    { id: 'h1', name: 'Running', planet: 'Mars', archived: false },
    { id: 'h2', name: 'Reading', planet: 'Moon', archived: false },
  ],
  habitCount: 2,
  plan: { habit: 'h1', hour: null, length: 50 },
  history: [
    { kind: 'session', at: 1, habit: 'h1', hour: null, credited: 600, honey: D(1) },
    { kind: 'session', at: 2, habit: null, hour: null, credited: 600, honey: D(1) },
    { kind: 'session', at: 3, habit: 'h2', hour: null, credited: 600, honey: D(1) },
  ],
});

describe('the Hour in a save', () => {
  it('is written at version 29 or later', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(29);
  });

  it('past sessions take their habit’s planet as their Hour; no-habit sessions take none', () => {
    const s = load(v28(played()))!;
    expect(s.history.map((e) => (e.kind === 'session' ? e.hour : undefined))).toEqual(['Mars', null, 'Moon']);
  });

  it('the plan takes its habit’s planet as its Hour', () => {
    expect(load(v28(played()))!.plan).toEqual({ habit: 'h1', hour: 'Mars', length: 50 });
    expect(load(v28({ ...played(), plan: { habit: null, hour: null, length: 25 } }))!.plan.hour).toBeNull();
  });

  it('a session under way takes its habit’s planet as its Hour, and its held time builds that planet’s Dignity', () => {
    const provisional = { ...NONE_AWAY, awaySeconds: 90, planets: { Mars: 90 } };
    const focus = { ...session('focus', 0, 'h1', 50), provisional };
    const s = load(v28({ ...played(), session: focus }))!;
    expect(s.session.hour).toBe('Mars');
    expect(s.session.provisional).toMatchObject({ planets: { Mars: 90 }, dignity: { Mars: 90 } });
  });

  it('an honesty report owed builds the Dignity of the planets it would have levelled, ☉ aside', () => {
    const honesty = { ...NONE_AWAY, awaySeconds: 90, planets: { Mars: 90, Sun: 90 } };
    expect(load(v28({ ...played(), honesty }))!.honesty!.dignity).toEqual({ Mars: 90 });
  });

  it('keeps the Hour across a save and load', () => {
    const state = { ...played(), plan: { habit: 'h1', hour: 'Moon' as const, length: 50 } };
    expect(load(createSaveStore(fakeStorage()).exportText(state))!.plan.hour).toBe('Moon');
  });
});
