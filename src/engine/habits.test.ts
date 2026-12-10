import { describe, expect, it } from 'vitest';
import { apply, attunablePlanets, initialState, mayRestore, PLANETS, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';

describe('habits', () => {
  it('may be made on any of the seven planets, ☉ among them, one habit to a planet', () => {
    expect(attunablePlanets(initialState())).toEqual(PLANETS);
    const s = habited();
    expect(attunablePlanets(s)).toEqual(PLANETS.filter((p) => p !== 'Moon' && p !== 'Mars'));
    expect(apply(s, { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 })).toBe(s);
  });

  it('get ids that are never reused, and record each planet as held', () => {
    const s = acted(habited(), { type: 'archiveHabit', habit: 'h2', at: 0 }, { type: 'createHabit', name: 'Study', planet: 'Sun', at: 0 });
    expect(s.habits.map((h) => h.id)).toEqual(['h1', 'h2', 'h3']);
    expect(s.heldSinceBivouac).toEqual(['Moon', 'Mars', 'Sun']);
  });

  it('refuse an empty name, and a name taken, ignoring case and spaces', () => {
    const s = habited();
    expect(apply(s, { type: 'createHabit', name: '  ', planet: 'Sun', at: 0 })).toBe(s);
    expect(apply(s, { type: 'createHabit', name: ' writing ', planet: 'Sun', at: 0 })).toBe(s);
    expect(acted(s, { type: 'renameHabit', habit: 'h1', name: ' Journal ', at: 0 }).habits[0]).toMatchObject({ id: 'h1', name: 'Journal', planet: 'Moon' });
    expect(apply(s, { type: 'renameHabit', habit: 'h1', name: 'running', at: 0 })).toBe(s);
  });

  it('keep their planet held after archiving: restored only in the bivouac (spec 06)', () => {
    const s = acted(habited(), { type: 'archiveHabit', habit: 'h1', at: 0 });
    expect(attunablePlanets(s)).not.toContain('Moon');
    expect(mayRestore(s, 'h1')).toBe(false);
    expect(apply(s, { type: 'restoreHabit', habit: 'h1', at: 0 })).toBe(s);
  });

  it('restore as they were onto a planet free since the bivouac, as an imported save may hold', () => {
    const archived = { ...acted(habited(), { type: 'archiveHabit', habit: 'h1', at: 0 }), heldSinceBivouac: ['Mars' as const] };
    expect(acted(archived, { type: 'restoreHabit', habit: 'h1', at: 0 }).habits[0]).toEqual({ id: 'h1', name: 'Writing', planet: 'Moon', archived: false });
    const taken = acted(archived, { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 });
    expect(mayRestore(taken, 'h1')).toBe(false);
  });

  it('archived, keep their history and intention, and leave the plan', () => {
    let s: GameState = acted(habited(), { type: 'setIntention', habit: 'h1', minutes: 60, at: 0 }, { type: 'setPlan', habit: 'h1', length: 25, at: 0 });
    s = acted(s, { type: 'archiveHabit', habit: 'h1', at: 0 });
    expect(s.habits[0]!.archived).toBe(true);
    expect(s.intentions).toEqual({ h1: 60 });
    expect(s.plan).toEqual({ habit: null, length: 25 });
    expect(apply(s, { type: 'archiveHabit', habit: 'h1', at: 0 })).toBe(s);
  });

  it('take an intention of whole minutes up to a day, or none', () => {
    const s = habited();
    expect(acted(s, { type: 'setIntention', habit: 'h1', minutes: 90, at: 0 }).intentions).toEqual({ h1: 90 });
    expect(acted(s, { type: 'setIntention', habit: 'h1', minutes: 90, at: 0 }, { type: 'setIntention', habit: 'h1', minutes: null, at: 0 }).intentions).toEqual({});
    for (const bad of [0, 1.5, 24 * 60 + 1]) expect(apply(s, { type: 'setIntention', habit: 'h1', minutes: bad, at: 0 })).toBe(s);
    expect(apply(s, { type: 'setIntention', habit: 'h9', minutes: 30, at: 0 })).toBe(s);
  });

  it('change nothing of the hive', () => {
    const s = acted(habited(), { type: 'setIntention', habit: 'h1', minutes: 30, at: 0 }, { type: 'renameHabit', habit: 'h2', name: 'Run', at: 0 });
    expect({ ...s, habits: [], habitCount: 0, heldSinceBivouac: [], intentions: {} }).toEqual({ ...initialState(0, 'lilith'), clock: 0 });
  });
});
