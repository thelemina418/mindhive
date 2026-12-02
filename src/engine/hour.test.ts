/** The Hour (spec 15, ADR 0012): a session levels its Hour, and its habit builds Dignity. */
import { describe, expect, it } from 'vitest';
import { advanceTo, apply, hourPlanets, initialState, planetDignity, TUNING, type Action, type GameState } from './engine';

const MIN = 60_000;

/** ♂ and ♃ unsealed, Running attuned to ♂ (h1). */
const running = (): GameState =>
  apply(advanceTo({ ...initialState(), unsealed: ['Mars', 'Jupiter'] }, 0), { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);

/** A visible session of `minutes` begun with `begin`, run to its end. */
function session(s: GameState, begin: Omit<Extract<Action, { type: 'beginFocus' }>, 'type' | 'at' | 'minutes'>, minutes = 30): GameState {
  const at = s.clock ?? 0;
  const begun = apply(s, { type: 'beginFocus', minutes, at, ...begin });
  return apply(advanceTo(begun, at + minutes * MIN), { type: 'endFocus', at: at + minutes * MIN });
}

describe('a session levels its Hour (ADR 0012)', () => {
  it('habit ♂ with Hour ♃ adds level to ♃ and ☉, and Dignity to ♂ only', () => {
    const s = session(running(), { habit: 'h1', hour: 'Jupiter' });
    expect(s.planetTime).toEqual({ Sun: 1800, Jupiter: 1800 });
    expect(planetDignity(s, 'Mars').hours).toBe(0.5);
    expect(planetDignity(s, 'Jupiter').hours).toBe(0);
  });

  it('a session with no habit still levels its Hour, and builds no Dignity', () => {
    const s = session(running(), { habit: null, hour: 'Jupiter' });
    expect(s.planetTime).toEqual({ Sun: 1800, Jupiter: 1800 });
    expect(s.dignity).toEqual({});
  });

  it('records its Hour in the history', () => {
    const s = session(running(), { habit: 'h1', hour: 'Jupiter' });
    expect(s.history.at(-1)).toMatchObject({ kind: 'session', habit: 'h1', hour: 'Jupiter' });
  });

  it('refuses ☉ and sealed planets as the Hour', () => {
    expect(apply(running(), { type: 'beginFocus', habit: 'h1', minutes: 25, hour: 'Sun', at: 0 }).session.mode).toBe('tending');
    expect(apply(running(), { type: 'beginFocus', habit: 'h1', minutes: 25, hour: 'Venus', at: 0 }).session.mode).toBe('tending');
  });

  describe('held away time', () => {
    const seconds = TUNING.awayStretch + 10;
    /** An untimed hidden session, habit ♂, Hour ♃, held for the honesty report. */
    const owed = () => {
      const begun = run(running(), { type: 'beginFocus', habit: 'h1', minutes: null, hour: 'Jupiter', at: 0 }, { type: 'hide', at: 0 });
      return apply(advanceTo(begun, seconds * 1000), { type: 'endFocus', at: seconds * 1000 });
    };

    it('counts toward neither until answered', () => {
      expect(owed().planetTime.Jupiter ?? 0).toBe(0);
      expect(planetDignity(owed(), 'Mars').hours).toBe(0);
    });

    it('counts toward the Hour’s level and the habit’s Dignity once answered Working', () => {
      const s = apply(owed(), { type: 'answerHonesty', working: true, at: seconds * 1000 });
      expect(s.planetTime).toEqual({ Sun: seconds, Jupiter: seconds });
      expect(s.dignity).toEqual({ Mars: seconds });
    });

    it('counts toward neither answered Not working', () => {
      const s = apply(owed(), { type: 'answerHonesty', working: false, at: seconds * 1000 });
      expect(s.planetTime).toEqual({});
      expect(s.dignity).toEqual({});
    });
  });
});

describe('the Hour in the plan (spec 15)', () => {
  /** Running ♂ (h1) and Reading ☽ (h2). */
  const two = () => apply(running(), { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 });

  it('a new plan has no Hour chosen; it starts on the habit’s planet', () => {
    expect(initialState().plan.hour).toBeNull();
    expect(apply(two(), { type: 'setPlan', habit: 'h1', at: 0 }).plan.hour).toBe('Mars');
  });

  it('changing the habit afterwards leaves the Hour as it is', () => {
    const worked = session(session(two(), { habit: 'h1' }), { habit: 'h2' });
    const s = run(worked, { type: 'setPlan', habit: 'h1', hour: 'Jupiter', at: worked.clock! }, { type: 'setPlan', habit: 'h2', at: worked.clock! });
    expect(s.plan).toMatchObject({ habit: 'h2', hour: 'Jupiter' });
    expect(apply(s, { type: 'beginFocus', habit: 'h1', minutes: 25, at: s.clock! }).session.hour).toBe('Jupiter');
  });

  it('a habit not yet worked leaves an Hour already chosen', () => {
    // Running (h1) has never been worked; the plan's Hour is ♃.
    const s = session(two(), { habit: 'h2', hour: 'Jupiter' });
    expect(apply(s, { type: 'setPlan', habit: 'h1', at: s.clock! }).plan.hour).toBe('Jupiter');
    expect(apply(s, { type: 'beginFocus', habit: 'h1', minutes: 25, at: s.clock! }).session.hour).toBe('Jupiter');
  });

  it('a plan with no Hour yet takes the first habit chosen’s planet, and keeps it', () => {
    const s = run(two(), { type: 'setPlan', habit: null, at: 0 });
    expect(s.plan.hour).toBeNull();
    const first = run(s, { type: 'setPlan', habit: 'h2', at: 0 }, { type: 'setPlan', habit: 'h1', at: 0 });
    expect(first.plan).toMatchObject({ habit: 'h1', hour: 'Moon' });
  });

  it('is set by setPlan and kept between sessions', () => {
    const s = session(apply(two(), { type: 'setPlan', habit: 'h2', hour: 'Jupiter', at: 0 }), { habit: 'h2' });
    expect(s.plan).toMatchObject({ habit: 'h2', hour: 'Jupiter' });
    expect(s.planetTime.Jupiter).toBe(1800);
    expect(s.dignity).toEqual({ Moon: 1800 });
  });

  it('a begin naming an Hour makes it the plan’s', () => {
    expect(session(two(), { habit: 'h2', hour: 'Jupiter' }).plan.hour).toBe('Jupiter');
  });

  it('a session with no habit and no Hour chosen begins on ☽, and leaves the plan with none', () => {
    const s = session(two(), { habit: null });
    expect(s.planetTime).toEqual({ Sun: 1800, Moon: 1800 });
    expect(s.plan.hour).toBeNull();
    expect(apply(s, { type: 'setPlan', habit: 'h1', at: s.clock! }).plan.hour).toBe('Mars');
  });

  it('can’t be ☉ or a sealed planet', () => {
    const s = two();
    expect(apply(s, { type: 'setPlan', hour: 'Sun', at: 0 })).toBe(s);
    expect(apply(s, { type: 'setPlan', hour: 'Saturn', at: 0 })).toBe(s);
    expect(hourPlanets(s)).toEqual(['Moon', 'Mars', 'Jupiter']);
  });
});
