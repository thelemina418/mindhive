import { describe, expect, it } from 'vitest';
import { advanceTo, apply, attunablePlanets, initialState, levelProgress, levelThreshold, planetLevel, plannedBegin, planetDignity, TUNING, type GameState, type Planet } from './engine';
import { all, inBivouac, planned, scenario, unsealed, withPlanetTime } from './scenario.test-helper';

const create = (s: GameState, name: string, planet: Planet) => apply(s, { type: 'createHabit', name, planet, at: 0 });

/** A 25-minute visible session on `habit` (null: no habit), run to its end. */
function session(s: GameState, habit: string | null): GameState {
  const at = s.clock ?? 0;
  const begun = apply(advanceTo(s, at), { type: 'beginFocus', habit, minutes: 25, at });
  return apply(advanceTo(begun, at + 25 * 60_000), { type: 'endFocus', at: at + 25 * 60_000 });
}

describe('one practice per planet (spec 14, ADR 0011)', () => {
  describe('☉ levels from all credited focus time', () => {
    it('a session with no habit credits ☉ and its Hour, ☽ by default (spec 15), and is kept in the history', () => {
      const s = session(initialState(), null);
      expect(s.planetTime).toEqual({ Sun: 25 * 60, Moon: 25 * 60 });
      expect(s.history).toMatchObject([{ kind: 'session', habit: null, credited: 25 * 60 }]);
    });

    it('a session on a ☉ habit with Hour ☽ builds ☉ Dignity and levels ☽ and ☉ (ADR 0013)', () => {
      const s = session(create(initialState(), 'Writing', 'Sun'), 'h1');
      expect(s.planetTime).toEqual({ Sun: 25 * 60, Moon: 25 * 60 });
      expect(planetDignity(s, 'Sun').hours).toBeCloseTo(25 / 60);
      expect(planetDignity(s, 'Moon').hours).toBe(0);
    });

    it('a session on a ♂ habit credits both ☉ and ♂', () => {
      const s = session(create(scenario(unsealed('Mars')), 'Running', 'Mars'), 'h1');
      expect(s.planetTime).toEqual({ Sun: 25 * 60, Mars: 25 * 60 });
    });
  });

  describe('the plan with no habit', () => {
    it('is kept as the plan, and begins at once once its length is set', () => {
      const s = apply(initialState(), { type: 'beginFocus', habit: null, minutes: 50, at: 0 });
      expect(s.plan).toEqual({ habit: null, hour: null, length: 50 });
      expect(plannedBegin(scenario(planned({ habit: null, length: 50 })))).toEqual({ habit: null, minutes: 50 });
    });

    it('setPlan can choose no habit', () => {
      const s = create(initialState(), 'Reading', 'Moon');
      const planned = apply(s, { type: 'setPlan', habit: 'h1', length: 25, at: 0 });
      expect(apply(planned, { type: 'setPlan', habit: null, at: 0 }).plan).toEqual({ habit: null, hour: 'Moon', length: 25 });
    });
  });
});

describe('☉ level thresholds (re-derived against the plain player, spec 14)', () => {
  it('☉ reads its own table, in hours of all credited focus; other planets keep theirs', () => {
    const H = 3600;
    expect(planetLevel(0.5 * H, 'Sun')).toBe(1);
    expect(planetLevel(2 * H - 1, 'Sun')).toBe(1);
    expect(planetLevel(2 * H, 'Sun')).toBe(2);
    expect(planetLevel(1.5 * H, 'Moon')).toBe(2);
    expect(levelThreshold(3, 'Sun')).toBe(TUNING.sunLevels[2]);
    expect(levelThreshold(3, 'Mars')).toBe(3);
  });

  it('levelProgress shows ☉ against its own table', () => {
    const s = scenario(withPlanetTime({ Sun: 3 * 3600 }));
    expect(levelProgress(s, 'Sun')).toMatchObject({ level: 2, next: TUNING.sunLevels[2] });
  });
});

describe('attunement: one habit per planet, changed only in the bivouac', () => {
  /** A game with ☿ and ♀ unsealed. */
  const open = (): GameState => scenario(unsealed('Mercury', 'Venus'));
  const act = (s: GameState, action: Record<string, unknown>) => apply(s, { at: 0, ...action } as Parameters<typeof apply>[1]);
  /** `s` swarmed into the bivouac, ☿ and ♀ unsealed so it may. */
  const bivouac = (s: GameState): GameState => all(unsealed('Mercury', 'Venus'), inBivouac())(s);
  const found = (s: GameState) => act(s, { type: 'found' });

  it('☉ holds one habit like every planet (ADR 0013): a fresh game offers ☉ and ☽, and a second habit is refused on ☉', () => {
    expect(attunablePlanets(initialState())).toEqual(['Sun', 'Moon']);
    const s = create(initialState(), 'Writing', 'Sun');
    expect(s.habits[0]).toMatchObject({ name: 'Writing', planet: 'Sun' });
    expect(attunablePlanets(s)).toEqual(['Moon']);
    expect(create(s, 'Journal', 'Sun')).toBe(s);
    const both = create(s, 'Reading', 'Moon');
    expect(act(bivouac(both), { type: 'reattune', habit: 'h2', planet: 'Sun' }).habits[1]!.planet).toBe('Moon');
  });

  it('a ☉ habit counts as held at founding, like any planet’s: archived outside the bivouac, ☉ waits for the next', () => {
    const s = found(bivouac(create(initialState(), 'Writing', 'Sun')));
    expect(s.heldSinceBivouac).toEqual(['Sun']);
    const archived = act(s, { type: 'archiveHabit', habit: 'h1' });
    expect(create(archived, 'Journal', 'Sun')).toBe(archived);
  });

  it('an existing habit moves to ☉ only in the bivouac', () => {
    const s = create(open(), 'Reading', 'Moon');
    expect(act(s, { type: 'reattune', habit: 'h1', planet: 'Sun' })).toBe(s);
    expect(act(bivouac(s), { type: 'reattune', habit: 'h1', planet: 'Sun' }).habits[0]!.planet).toBe('Sun');
  });

  it('a planet that holds a habit takes no second one', () => {
    const s = create(open(), 'Reading', 'Moon');
    expect(create(s, 'Journal', 'Moon')).toBe(s);
    expect(attunablePlanets(s)).toEqual(['Sun', 'Mercury', 'Venus']);
    const both = create(s, 'Running', 'Mercury');
    expect(act(bivouac(both), { type: 'reattune', habit: 'h2', planet: 'Moon' }).habits[1]!.planet).toBe('Mercury');
  });

  it('re-attuning works only in the bivouac', () => {
    const s = create(open(), 'Reading', 'Moon');
    expect(act(s, { type: 'reattune', habit: 'h1', planet: 'Venus' })).toBe(s);
    expect(act(bivouac(s), { type: 'reattune', habit: 'h1', planet: 'Venus' }).habits[0]!.planet).toBe('Venus');
  });

  it('archiving works at any time, but the freed planet takes a new habit only in the bivouac', () => {
    const archived = act(create(open(), 'Reading', 'Moon'), { type: 'archiveHabit', habit: 'h1' });
    expect(archived.habits[0]!.archived).toBe(true);
    expect(attunablePlanets(archived)).toEqual(['Sun', 'Mercury', 'Venus']);
    expect(create(archived, 'Journal', 'Moon')).toBe(archived);
    const filled = create(bivouac(archived), 'Journal', 'Moon');
    expect(filled.habits[1]).toMatchObject({ name: 'Journal', planet: 'Moon' });
  });

  it('a planet that has held no habit since the last bivouac takes one at any time', () => {
    const s = create(open(), 'Running', 'Mercury');
    expect(s.habits[0]).toMatchObject({ planet: 'Mercury' });
    // Emptied in the bivouac and founded empty: free again until it next holds one.
    const emptied = found(act(bivouac(s), { type: 'archiveHabit', habit: 'h1' }));
    expect(emptied.bivouac).toBe(false);
    expect(attunablePlanets(emptied)).toContain('Mercury');
    expect(create(emptied, 'Writing', 'Mercury').habits[1]).toMatchObject({ planet: 'Mercury' });
  });

  it('restoring an archived habit follows the same rules', () => {
    const archived = act(create(open(), 'Reading', 'Moon'), { type: 'archiveHabit', habit: 'h1' });
    expect(act(archived, { type: 'restoreHabit', habit: 'h1' })).toBe(archived);
    expect(act(bivouac(archived), { type: 'restoreHabit', habit: 'h1' }).habits[0]!.archived).toBe(false);
    // Its planet taken in the bivouac by another habit: no restore while it holds one.
    const taken = create(bivouac(archived), 'Journal', 'Moon');
    expect(act(taken, { type: 'restoreHabit', habit: 'h1' })).toBe(taken);
  });

  it('refuses a duplicate name on create, as on rename', () => {
    const s = create(open(), 'Reading', 'Moon');
    expect(create(s, ' reading ', 'Mercury')).toBe(s);
  });
});
