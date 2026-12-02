/** Saves across spec 16's ☉ practice (#135, ADR 0013): no migration, and ☉ free to take a habit at once. */
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { apply, attunablePlanets, initialState, type GameState } from '../engine/engine';

const roundTrip = (state: GameState): GameState => {
  const text = createSaveStore(fakeStorage()).exportText(state);
  return createSaveStore(fakeStorage({ [KEY]: text })).load()!;
};

describe('☉ practice in a save', () => {
  it('an existing save loads unchanged and may attune a new habit to ☉ at once', () => {
    const before = apply(initialState(), { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 });
    const s = roundTrip(before);
    expect(s.habits).toEqual(before.habits);
    expect(s.heldSinceBivouac).toEqual(['Moon']);
    expect(attunablePlanets(s)).toEqual(['Sun']);
    expect(apply(s, { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 }).habits[1]).toMatchObject({ name: 'Writing', planet: 'Sun' });
  });

  it('keeps a ☉ habit and its Dignity through a save', () => {
    const s = roundTrip({ ...apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 }), dignity: { Sun: 3600 } });
    expect(s.habits[0]).toMatchObject({ planet: 'Sun' });
    expect(s.dignity).toEqual({ Sun: 3600 });
  });
});
