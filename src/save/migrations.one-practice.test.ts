/** Saves across spec 14's one practice per planet (#117): the v26 → v27 migration. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { apply, initialState, type GameState, type Habit } from '../engine/engine';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** A state with `habits`, exported, then put back as version 26 wrote it: with no attunement record. */
const v26 = (habits: Habit[]): string => {
  const state: GameState = { ...initialState(), unsealed: ['Mercury', 'Venus'], habits, habitCount: habits.length };
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  delete blob.state.heldSinceBivouac;
  delete blob.state.reattunement;
  return JSON.stringify({ ...blob, version: 26 });
};
const habit = (id: string, name: string, planet: Habit['planet'], archived = false): Habit => ({ id, name, planet, archived });

describe('one practice per planet in a save', () => {
  it('is written at version 27 or later', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(27);
  });

  it('loads a save that keeps the rules with the Re-attunement closed, its planets held since the bivouac', () => {
    const s = load(v26([habit('h1', 'Reading', 'Moon'), habit('h2', 'Running', 'Mercury'), habit('h3', 'Old', 'Sun', true)]))!;
    expect(s.reattunement).toBe(false);
    expect(s.heldSinceBivouac).toEqual(['Moon', 'Mercury']);
  });

  it('keeps a habit on ☉, which holds one like every planet (ADR 0013), as held since the bivouac', () => {
    const s = load(v26([habit('h1', 'Writing', 'Sun'), habit('h2', 'Reading', 'Moon')]))!;
    expect(s.reattunement).toBe(false);
    expect(s.heldSinceBivouac).toEqual(['Sun', 'Moon']);
  });

  it('opens the one-time Re-attunement for a planet holding several', () => {
    expect(load(v26([habit('h1', 'Reading', 'Moon'), habit('h2', 'Journal', 'Moon')]))!.reattunement).toBe(true);
  });

  it('lets the habits be re-attuned and archived outside the bivouac until they comply, then closes for good', () => {
    let s = load(v26([habit('h1', 'Writing', 'Sun'), habit('h2', 'Reading', 'Moon'), habit('h3', 'Journal', 'Moon')]))!;
    expect(s.bivouac).toBe(false);
    s = apply(s, { type: 'reattune', habit: 'h1', planet: 'Mercury', at: 0 });
    expect(s.habits[0]!.planet).toBe('Mercury');
    expect(s.reattunement).toBe(true);
    s = apply(s, { type: 'archiveHabit', habit: 'h3', at: 0 });
    expect(s.habits[2]!.archived).toBe(true);
    expect(s.reattunement).toBe(false);
    // Closed: re-attuning waits for the bivouac again.
    expect(apply(s, { type: 'reattune', habit: 'h1', planet: 'Venus', at: 0 })).toBe(s);
  });

  it('keeps the archived habits’ history', () => {
    const state: GameState = {
      ...initialState(),
      habits: [habit('h1', 'Reading', 'Moon'), habit('h2', 'Journal', 'Moon')],
      habitCount: 2,
    };
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
    blob.state.history = [{ kind: 'session', at: 1, habit: 'h2', credited: 600, honey: blob.state.honey }];
    delete blob.state.heldSinceBivouac;
    delete blob.state.reattunement;
    const s = apply(load(JSON.stringify({ ...blob, version: 26 }))!, { type: 'archiveHabit', habit: 'h2', at: 0 });
    expect(s.history).toMatchObject([{ habit: 'h2', credited: 600 }]);
  });
});
