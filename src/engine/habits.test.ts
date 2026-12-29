import { describe, expect, it } from 'vitest';
import { advanceTo, apply, initialState, OWN_LINE_MOST, permits, type GameState } from './engine';
import { acted, focusing, habited } from './cadence.test-helper';

const MIN = 60_000;

/** Fifteen minutes given to ☿, labelled `habit`, over and dismissed. */
const worked = (habit: string | null, start: GameState = acted(habited(), { type: 'createHabit', name: 'Reading', planet: 'Mercury', at: 0 })): GameState => {
  const at = start.clock! + 15 * MIN;
  return acted(advanceTo(acted(start, { type: 'beginFocus', planet: 'Mercury', habit, minutes: null, at: start.clock! }), at), { type: 'endFocus', at }, { type: 'dismiss', at });
};

describe('habits are labels under a planet (spec 10, part 1; ADR 0037)', () => {
  it('may be any number to a planet, with ids that are never reused', () => {
    const s = acted(habited(), { type: 'createHabit', name: 'Dreams', planet: 'Moon', at: 0 }, { type: 'archiveHabit', habit: 'h3', at: 0 }, { type: 'createHabit', name: 'Study', planet: 'Moon', at: 0 });
    expect(s.habits.map((h) => [h.id, h.planet])).toEqual([['h1', 'Moon'], ['h2', 'Mars'], ['h3', 'Moon'], ['h4', 'Moon']]);
  });

  it('refuse an empty name, and a name taken on any planet, ignoring case and spaces', () => {
    const s = habited();
    expect(apply(s, { type: 'createHabit', name: '  ', planet: 'Sun', at: 0 })).toBe(s);
    expect(apply(s, { type: 'createHabit', name: ' writing ', planet: 'Sun', at: 0 })).toBe(s);
    expect(acted(s, { type: 'renameHabit', habit: 'h1', name: ' Journal ', at: 0 }).habits[0]).toMatchObject({ id: 'h1', name: 'Journal', planet: 'Moon' });
    expect(apply(s, { type: 'renameHabit', habit: 'h1', name: 'running', at: 0 })).toBe(s);
  });

  it('archived, keep the sessions they label and leave the plan its planet, and are restored at any time', () => {
    const s = acted(worked('h3'), { type: 'archiveHabit', habit: 'h3', at: 15 * MIN });
    expect(s.history[0]).toMatchObject({ planet: 'Mercury', habit: 'h3' });
    expect(s.plan).toEqual({ planet: 'Mercury', habit: null, length: 'untimed' });
    expect(apply(s, { type: 'archiveHabit', habit: 'h3', at: 15 * MIN })).toBe(s);
    expect(acted(s, { type: 'restoreHabit', habit: 'h3', at: 15 * MIN }).habits[2]).toEqual({ id: 'h3', name: 'Reading', planet: 'Mercury', archived: false });
    expect(permits(s, { type: 'restoreHabit', habit: 'h1' })).not.toBe(true);
  });

  it('move to another planet at once, and no credited second moves with them', () => {
    const before = worked('h3');
    const s = acted(before, { type: 'moveHabit', habit: 'h3', planet: 'Venus', at: 15 * MIN });
    expect(s.habits[2]!.planet).toBe('Venus');
    expect(s.planetTime).toEqual(before.planetTime);
    expect(s.credited).toBe(before.credited);
    expect(s.history).toEqual(before.history);
    // The plan stays on its planet, and loses a label no longer under it.
    expect(s.plan).toEqual({ planet: 'Mercury', habit: null, length: 'untimed' });
    for (const [habit, planet] of [['h3', 'Venus'], ['h9', 'Sun']] as const) expect(apply(s, { type: 'moveHabit', habit, planet, at: 15 * MIN })).toBe(s);
  });

  it('move in the middle of a session they label, its time going on to the planet it was given to', () => {
    const half = advanceTo(focusing(50, 'h1'), 20 * MIN);
    const s = acted(advanceTo(acted(half, { type: 'moveHabit', habit: 'h1', planet: 'Mars', at: 20 * MIN }), 40 * MIN), { type: 'endFocus', at: 40 * MIN });
    expect(s.planetTime).toEqual({ Sun: 2400, Moon: 2400 });
    expect(s.report).toMatchObject({ planet: 'Moon', habit: 'h1' });
  });

  it('change nothing of the hive', () => {
    const s = acted(habited(), { type: 'setIntention', planet: 'Moon', minutes: 30, at: 0 }, { type: 'renameHabit', habit: 'h2', name: 'Run', at: 0 }, { type: 'moveHabit', habit: 'h2', planet: 'Sun', at: 0 }, { type: 'setOwnLine', planet: 'Mars', line: 'strength', at: 0 });
    expect({ ...s, habits: [], habitCount: 0, intentions: {}, ownLines: {} }).toEqual({ ...initialState(0, 'lilith'), clock: 0 });
  });
});

describe('a past session’s label (spec 10, part 1)', () => {
  it('is set, changed and cleared, its planet and time as they were', () => {
    const bare = acted(worked(null), { type: 'createHabit', name: 'Code', planet: 'Mercury', at: 15 * MIN });
    const was = bare.history[0]!;
    const set = acted(bare, { type: 'setLabel', entry: 0, habit: 'h3', at: 15 * MIN });
    expect(set.history).toEqual([{ ...was, habit: 'h3' }]);
    const changed = acted(set, { type: 'setLabel', entry: 0, habit: 'h4', at: 15 * MIN });
    expect(changed.history).toEqual([{ ...was, habit: 'h4' }]);
    expect(acted(changed, { type: 'setLabel', entry: 0, habit: null, at: 15 * MIN })).toEqual(bare);
  });

  it('is a habit under the session’s own planet, not archived, and a breather takes none', () => {
    const rested = advanceTo(acted(worked(null), { type: 'takeBreather', at: 15 * MIN }), 25 * MIN);
    expect(rested.history.map((e) => e.kind)).toEqual(['session', 'breather']);
    const s = acted(rested, { type: 'dismiss', at: 25 * MIN }, { type: 'archiveHabit', habit: 'h3', at: 25 * MIN });
    for (const [entry, habit] of [[0, 'h1'], [0, 'h3'], [0, 'h9'], [1, null], [5, null]] as const) expect(apply(s, { type: 'setLabel', entry, habit, at: 25 * MIN }), `${entry} ${habit}`).toBe(s);
  });

  it('is changed on the report still showing the session too, and on no other', () => {
    const s = acted(advanceTo(focusing(null, null, 'Moon'), 15 * MIN), { type: 'endFocus', at: 15 * MIN });
    expect(acted(s, { type: 'setLabel', entry: 0, habit: 'h1', at: 15 * MIN }).report).toMatchObject({ planet: 'Moon', habit: 'h1' });
    const again = acted(advanceTo(acted(worked(null), { type: 'beginFocus', planet: 'Mercury', habit: null, minutes: null, at: 15 * MIN }), 30 * MIN), { type: 'endFocus', at: 30 * MIN });
    expect(acted(again, { type: 'setLabel', entry: 0, habit: 'h3', at: 30 * MIN }).report).toEqual(again.report);
  });
});

describe('a planet’s intention and own line (spec 10, part 1)', () => {
  it('takes an intention of whole minutes up to a day, or none', () => {
    const s = habited();
    const set = acted(s, { type: 'setIntention', planet: 'Moon', minutes: 90, at: 0 });
    expect(set.intentions).toEqual({ Moon: 90 });
    expect(acted(set, { type: 'setIntention', planet: 'Moon', minutes: null, at: 0 }).intentions).toEqual({});
    for (const bad of [0, 1.5, 24 * 60 + 1]) expect(apply(s, { type: 'setIntention', planet: 'Moon', minutes: bad, at: 0 })).toBe(s);
  });

  it('takes an own line, trimmed, of so many characters at most, and an empty one clears it', () => {
    const s = habited();
    const set = acted(s, { type: 'setOwnLine', planet: 'Mercury', line: '  the book, and letters  ', at: 0 });
    expect(set.ownLines).toEqual({ Mercury: 'the book, and letters' });
    expect(acted(set, { type: 'setOwnLine', planet: 'Mercury', line: '  ', at: 0 }).ownLines).toEqual({});
    expect(apply(s, { type: 'setOwnLine', planet: 'Mercury', line: 'x'.repeat(OWN_LINE_MOST + 1), at: 0 })).toBe(s);
  });
});
