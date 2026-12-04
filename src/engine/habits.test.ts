import { describe, expect, it } from 'vitest';
import { apply, initialState, type GameState, type Planet } from './engine';
import { D } from './num';
import { acted, all, inBivouac, owingReport, scenario, throughBivouac, unsealed, withHistory, withPlanetTime } from './scenario.test-helper';

const SESSION = { kind: 'session', at: 5, habit: 'h1', hour: null, credited: 600, honey: D(10) } as const;
const intended = acted({ type: 'setIntention', habit: 'h1', minutes: 30, at: 0 });

const create = (s: GameState, name: string, planet: Planet) => apply(s, { type: 'createHabit', name, planet, at: 0 });
/** A game with ☿ unsealed, so two planets take habits. */
const opened = (): GameState => scenario(unsealed('Mercury'));
/** `s` swarmed into the bivouac, ♀ unsealed so it may. */
const bivouac = (s: GameState): GameState => all(unsealed('Venus'), inBivouac())(s);

describe('habits', () => {
  it('start empty', () => {
    expect(initialState().habits).toEqual([]);
  });

  it('createHabit adds a habit attuned to ☿ or ☽, in order, with deterministic ids', () => {
    const s = create(create(opened(), 'Writing', 'Mercury'), 'Reading', 'Moon');
    expect(s.habits).toEqual([
      { id: 'h1', name: 'Writing', planet: 'Mercury', archived: false },
      { id: 'h2', name: 'Reading', planet: 'Moon', archived: false },
    ]);
  });

  it('createHabit trims the name and refuses an empty one', () => {
    const s = initialState();
    expect(create(s, '', 'Moon')).toBe(s);
    expect(create(s, '   ', 'Moon')).toBe(s);
    expect(create(s, '  Writing ', 'Moon').habits[0]!.name).toBe('Writing');
  });

  it('createHabit refuses a sealed planet', () => {
    const s = initialState();
    expect(create(s, 'Writing', 'Mercury')).toBe(s);
  });

  describe('beginFocus', () => {
    const writing = () => create(opened(), 'Writing', 'Mercury');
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
      const focusing = begin(writing(), 'h1', 25);
      expect(begin(focusing, 'h1', 50)).toBe(focusing);
      const s = owingReport(5_000)(writing());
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
    const writing = () => create(opened(), 'Writing', 'Mercury');

    it('changes a habit’s planet in the bivouac', () => {
      const s = apply(bivouac(writing()), { type: 'reattune', habit: 'h1', planet: 'Moon', at: 0 });
      expect(s.habits).toEqual([{ id: 'h1', name: 'Writing', planet: 'Moon', archived: false }]);
    });

    it('is refused for a sealed planet or an unknown habit', () => {
      const s = bivouac(writing());
      expect(apply(s, { type: 'reattune', habit: 'h1', planet: 'Mars', at: 0 })).toBe(s);
      expect(apply(s, { type: 'reattune', habit: 'h9', planet: 'Moon', at: 0 })).toBe(s);
    });
  });

  describe('renameHabit', () => {
    const two = () => create(create(opened(), 'Writing', 'Mercury'), 'Reading', 'Moon');
    const rename = (s: GameState, habit: string, name: string) => apply(s, { type: 'renameHabit', habit, name, at: 0 });

    it('renames a habit to the trimmed name, keeping its id, planet, intention and history', () => {
      const before = all(intended, withHistory(SESSION))(two());
      const s = rename(before, 'h1', '  Journal ');
      expect(s.habits).toEqual([
        { id: 'h1', name: 'Journal', planet: 'Mercury', archived: false },
        { id: 'h2', name: 'Reading', planet: 'Moon', archived: false },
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

  describe('archiveHabit and restoreHabit', () => {
    const two = () => create(create(opened(), 'Writing', 'Mercury'), 'Reading', 'Moon');
    const archive = (s: GameState, habit: string) => apply(s, { type: 'archiveHabit', habit, at: 0 });
    const restore = (s: GameState, habit: string) => apply(s, { type: 'restoreHabit', habit, at: 0 });

    it('archives a habit, keeping its name, planet, intention, history and planet time', () => {
      const before = all(intended, withPlanetTime({ Sun: 600 }), withHistory(SESSION))(two());
      const s = archive(before, 'h1');
      expect(s.habits).toEqual([
        { id: 'h1', name: 'Writing', planet: 'Mercury', archived: true },
        { id: 'h2', name: 'Reading', planet: 'Moon', archived: false },
      ]);
      expect(s.intentions).toBe(before.intentions);
      expect(s.history).toBe(before.history);
      expect(s.planetTime).toBe(before.planetTime);
    });

    it('restores an archived habit as it was, in the bivouac', () => {
      const s = two();
      expect(restore(bivouac(archive(s, 'h1')), 'h1').habits).toEqual(s.habits);
    });

    it('refuses to archive an archived or unknown habit, or to restore one not archived', () => {
      const s = archive(two(), 'h1');
      expect(archive(s, 'h1')).toBe(s);
      expect(archive(s, 'h9')).toBe(s);
      expect(restore(s, 'h2')).toBe(s);
      expect(restore(s, 'h9')).toBe(s);
    });

    it('takes the habit from a plan that names it, keeping the length', () => {
      let s = apply(two(), { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
      s = apply(s, { type: 'endFocus', at: 60_000 });
      s = apply(s, { type: 'dismiss', at: 60_000 });
      expect(s.plan).toEqual({ habit: 'h1', hour: 'Mercury', length: 25 });
      expect(archive(s, 'h1').plan).toEqual({ habit: null, hour: 'Mercury', length: 25 });
      expect(archive(s, 'h2').plan).toEqual({ habit: 'h1', hour: 'Mercury', length: 25 });
    });

    it('refuses a focus session on an archived habit until it is restored', () => {
      const s = archive(two(), 'h1');
      expect(apply(s, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 })).toBe(s);
      // Restored once its planet is free again: after a bivouac that left it empty.
      expect(apply(restore(all(unsealed('Venus'), throughBivouac())(s), 'h1'), { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }).session.mode).toBe('focus');
    });
  });
});
