import { describe, expect, it } from 'vitest';
import { apply, initialState, type GameState, type Planet } from './engine';
import { D } from './num';

const create = (s: GameState, name: string, planet: Planet) => apply(s, { type: 'createHabit', name, planet, at: 0 });

describe('habits', () => {
  it('start empty', () => {
    expect(initialState().habits).toEqual([]);
  });

  it('createHabit adds a habit attuned to ☉ or ☽, in order, with deterministic ids', () => {
    const s = create(create(initialState(), 'Writing', 'Sun'), 'Reading', 'Moon');
    expect(s.habits).toEqual([
      { id: 'h1', name: 'Writing', planet: 'Sun' },
      { id: 'h2', name: 'Reading', planet: 'Moon' },
    ]);
  });

  it('createHabit trims the name and refuses an empty one', () => {
    const s = initialState();
    expect(create(s, '', 'Sun')).toBe(s);
    expect(create(s, '   ', 'Sun')).toBe(s);
    expect(create(s, '  Writing ', 'Sun').habits[0]!.name).toBe('Writing');
  });

  it('createHabit refuses a sealed planet', () => {
    const s = initialState();
    expect(create(s, 'Writing', 'Mercury')).toBe(s);
  });

  describe('beginFocus', () => {
    const writing = () => create(initialState(), 'Writing', 'Sun');
    const begin = (s: GameState, habit: string, minutes: number) => apply(s, { type: 'beginFocus', habit, minutes, at: 5_000 });

    for (const minutes of [25, 50, 90, 10, 37, 180]) {
      it(`starts focus on a known habit for ${minutes} minutes, recording both`, () => {
        const s = begin(writing(), 'h1', minutes);
        expect(s.session).toMatchObject({ mode: 'focus', since: 5_000, habit: 'h1', minutes });
      });
    }

    it('is refused for an unknown habit, or a length outside 10–180', () => {
      const s = writing();
      for (const [habit, minutes] of [['h9', 25], ['h1', 9], ['h1', 181], ['h1', 25.5], ['h1', NaN]] as const) {
        expect(begin(s, habit, minutes)).toBe(s);
      }
    });

    it('is refused while honesty is owed, or already in focus', () => {
      let s = begin(writing(), 'h1', 25);
      expect(begin(s, 'h1', 50)).toBe(s);
      s = apply(s, { type: 'hide', at: 5_000 });
      s = apply(s, { type: 'show', at: 65_000 });
      // The 60 s hidden are owed once the session ends.
      s = { ...s, session: { ...s.session, provisional: { ...s.session.provisional, awaySeconds: 60 } } };
      s = apply(s, { type: 'endFocus', at: 65_000 });
      expect(s.honesty).not.toBeNull();
      expect(begin(s, 'h1', 25)).toBe(s);
    });

    it('remembers the last-used habit in the plan, through the end of the session', () => {
      let s = create(writing(), 'Reading', 'Moon');
      expect(s.plan.habit).toBeNull();
      s = begin(s, 'h2', 25);
      s = apply(s, { type: 'endFocus', at: 10_000 });
      expect(s.plan.habit).toBe('h2');
      expect(s.session).toMatchObject({ mode: 'tending', habit: null, minutes: null });
    });
  });

  describe('reattune', () => {
    const writing = () => create(initialState(), 'Writing', 'Sun');

    it('changes a habit’s planet', () => {
      const s = apply(writing(), { type: 'reattune', habit: 'h1', planet: 'Moon', at: 0 });
      expect(s.habits).toEqual([{ id: 'h1', name: 'Writing', planet: 'Moon' }]);
    });

    it('is refused for a sealed planet or an unknown habit', () => {
      const s = writing();
      expect(apply(s, { type: 'reattune', habit: 'h1', planet: 'Mercury', at: 0 })).toBe(s);
      expect(apply(s, { type: 'reattune', habit: 'h9', planet: 'Moon', at: 0 })).toBe(s);
    });
  });

  describe('renameHabit', () => {
    const two = () => create(create(initialState(), 'Writing', 'Sun'), 'Reading', 'Moon');
    const rename = (s: GameState, habit: string, name: string) => apply(s, { type: 'renameHabit', habit, name, at: 0 });

    it('renames a habit to the trimmed name, keeping its id, planet, intention and history', () => {
      const before = { ...two(), intentions: { h1: 30 }, history: [{ kind: 'session' as const, at: 5, habit: 'h1', credited: 600, honey: D(10) }] };
      const s = rename(before, 'h1', '  Journal ');
      expect(s.habits).toEqual([
        { id: 'h1', name: 'Journal', planet: 'Sun' },
        { id: 'h2', name: 'Reading', planet: 'Moon' },
      ]);
      expect(s.intentions).toBe(before.intentions);
      expect(s.history).toBe(before.history);
    });

    it('allows a change of case to the same habit’s own name', () => {
      expect(rename(two(), 'h1', 'writing').habits[0]!.name).toBe('writing');
    });

    it('is refused for an empty name, another habit’s name in any case, or an unknown habit', () => {
      const s = two();
      for (const [habit, name] of [['h1', ''], ['h1', '   '], ['h1', 'Reading'], ['h1', ' reading '], ['h9', 'Journal']] as const) {
        expect(rename(s, habit, name)).toBe(s);
      }
    });
  });
});
