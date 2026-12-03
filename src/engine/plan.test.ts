/** The plan and untimed focus sessions (spec 10, Focus sessions; #81). */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, elapsedSeconds, initialState, plannedBegin, remainingSeconds, type GameState } from './engine';
import { eq } from './num';
import { createSaveStore } from '../save/store';
import { fakeStorage } from '../save/store.test-helper';
import { aside } from './target.test-helper';

/** The opening hive with Sol on A, next to the Heart (1.6 honey/s, its target taking nothing), ☿ unsealed, and two habits: Writing ☿ (h1) and Reading ☽ (h2). */
const hived = (): GameState => {
  let s = apply({ ...initialState(), unsealed: ['Mercury'] }, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
  s = apply(s, { type: 'createHabit', name: 'Writing', planet: 'Mercury', at: 0 });
  return aside(apply(s, { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 }));
};

/** An untimed session on Writing begun at 0, with the clock started at 0. */
const untimed = (): GameState => advanceTo(apply(hived(), { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 }), 0);

const MIN = 60_000;

describe('the plan', () => {
  it('is unset in a new game', () => {
    expect(initialState().plan).toEqual({ habit: null, hour: null, length: null });
    expect(plannedBegin(hived())).toBeNull();
  });

  it('is updated on every begin: the habit and the length', () => {
    const s = apply(hived(), { type: 'beginFocus', habit: 'h2', minutes: 50, at: 0 });
    expect(s.plan).toEqual({ habit: 'h2', hour: 'Moon', length: 50 });
    const again = apply(apply(s, { type: 'endFocus', at: MIN }), { type: 'beginFocus', habit: 'h1', minutes: null, at: MIN });
    // The Hour chosen stays when the habit changes (spec 15).
    expect(again.plan).toEqual({ habit: 'h1', hour: 'Moon', length: 'untimed' });
  });

  it('is kept between sessions', () => {
    const s = apply(apply(hived(), { type: 'beginFocus', habit: 'h2', minutes: 90, at: 0 }), { type: 'endFocus', at: MIN });
    expect(s.session.mode).toBe('tending');
    expect(s.plan).toEqual({ habit: 'h2', hour: 'Moon', length: 90 });
  });

  it('is left as it was by a refused begin', () => {
    const s = apply(hived(), { type: 'beginFocus', habit: 'h2', minutes: 50, at: 0 });
    const ended = apply(s, { type: 'endFocus', at: MIN });
    expect(apply(ended, { type: 'beginFocus', habit: 'h9', minutes: 25, at: MIN }).plan).toEqual({ habit: 'h2', hour: 'Moon', length: 50 });
    expect(apply(ended, { type: 'beginFocus', habit: 'h1', minutes: 9, at: MIN }).plan).toEqual({ habit: 'h2', hour: 'Moon', length: 50 });
  });

  describe('begins at once with both fields set', () => {
    it('gives the habit and minutes to begin with', () => {
      expect(plannedBegin({ ...hived(), plan: { habit: 'h2', hour: null, length: 50 } })).toEqual({ habit: 'h2', minutes: 50 });
    });

    it('gives null minutes for an untimed plan', () => {
      expect(plannedBegin({ ...hived(), plan: { habit: 'h1', hour: null, length: 'untimed' } })).toEqual({ habit: 'h1', minutes: null });
    });

    it('not with the length unset; with no habit it begins on none (spec 14)', () => {
      expect(plannedBegin({ ...hived(), plan: { habit: 'h1', hour: null, length: null } })).toBeNull();
      expect(plannedBegin({ ...hived(), plan: { habit: null, hour: null, length: 25 } })).toEqual({ habit: null, minutes: 25 });
    });

    it('not when the habit no longer exists: a deleted habit counts as unset', () => {
      expect(plannedBegin({ ...hived(), plan: { habit: 'h7', hour: null, length: 25 } })).toBeNull();
    });
  });
});

describe('an untimed session', () => {
  it('records no planned length', () => {
    expect(untimed().session).toMatchObject({ mode: 'focus', habit: 'h1', minutes: null });
  });

  it('counts up: its elapsed time is its trusted and provisional time', () => {
    let s = advanceTo(untimed(), 5 * MIN);
    expect(elapsedSeconds(s)).toBe(300);
    s = apply(s, { type: 'hide', at: 5 * MIN });
    s = advanceTo(s, 15 * MIN);
    expect(elapsedSeconds(s)).toBe(900);
    expect(elapsedSeconds(initialState())).toBe(0);
  });

  it('holds still while paused', () => {
    const s = apply(advanceTo(untimed(), 5 * MIN), { type: 'pause', at: 5 * MIN });
    expect(elapsedSeconds(advanceTo(s, 20 * MIN))).toBe(300);
  });

  it('produces and credits as a planned one does', () => {
    const s = advanceTo(untimed(), 30 * MIN);
    expect(s.session.mode).toBe('focus');
    expect(s.credited).toBe(1800);
    expect(eq(s.honey, 2880)).toBe(true);
  });

  it('runs on past every preset length', () => {
    const s = advanceTo(untimed(), 179 * MIN);
    expect(s.session.mode).toBe('focus');
    expect(remainingSeconds(s)).toBe(60);
  });

  it('ends by itself at 180 minutes, as a planned one ends at its length', () => {
    const s = advanceTo(untimed(), 240 * MIN);
    expect(s.session).toMatchObject({ mode: 'tending', since: 180 * MIN });
    expect(s.credited).toBe(180 * 60);
    expect(s.report).toMatchObject({ at: 180 * MIN, credited: 180 * 60 });
  });

  it('gives the same end for many advanceTo calls as for one', () => {
    const once = advanceTo(untimed(), 200 * MIN);
    let many = untimed();
    for (let at = 61_000; at <= 200 * MIN; at += 61_000) many = advanceTo(many, at);
    many = advanceTo(many, 200 * MIN);
    expect(many.session).toEqual(once.session);
    expect(many.credited).toBe(once.credited);
  });

  it('banks a breather as usual: credited ÷ 5, within 5 to 15 minutes', () => {
    const end = (minutes: number) => apply(advanceTo(untimed(), minutes * MIN), { type: 'endFocus', at: minutes * MIN });
    expect(end(9).banked).toBeNull();
    expect(end(30).banked).toBe(360);
    expect(advanceTo(untimed(), 180 * MIN).banked).toBe(900);
  });

  describe('away time', () => {
    it('is provisional, and the honesty report settles it', () => {
      let s = advanceTo(untimed(), 10 * MIN);
      s = apply(s, { type: 'hide', at: 10 * MIN });
      s = advanceTo(s, 70 * MIN);
      s = apply(s, { type: 'show', at: 70 * MIN });
      s = apply(s, { type: 'endFocus', at: 70 * MIN });
      expect(s.credited).toBe(600);
      expect(s.honesty?.awaySeconds).toBe(3600);
      const working = apply(s, { type: 'answerHonesty', working: true, at: 70 * MIN });
      expect(working.credited).toBe(4200);
      expect(working.banked).toBe(840);
      const not = apply(s, { type: 'answerHonesty', working: false, at: 70 * MIN });
      expect(not.credited).toBe(600);
    });

    it('owes no more than the 180-minute end after a hidden or closed tab', () => {
      let s = advanceTo(untimed(), 10 * MIN);
      s = apply(s, { type: 'hide', at: 10 * MIN });
      s = advanceTo(s, 12 * 60 * MIN);
      expect(s.session.mode).toBe('tending');
      expect(s.credited).toBe(600);
      expect(s.honesty?.awaySeconds).toBe(170 * 60);
    });
  });

  it('is refused like any begin outside tending', () => {
    const s = untimed();
    expect(apply(s, { type: 'beginFocus', habit: 'h2', minutes: null, at: MIN })).toBe(s);
  });

  it('advances its countdown to the 180-minute end through advance, as well as advanceTo', () => {
    expect(remainingSeconds(advance(untimed(), 600, 'focus'))).toBe(170 * 60);
  });
});

describe('setPlan (spec 13)', () => {
  it('sets the habit, the length, or both, leaving the other as it was', () => {
    let s = apply(hived(), { type: 'setPlan', habit: 'h2', at: 0 });
    expect(s.plan).toEqual({ habit: 'h2', hour: 'Moon', length: null });
    s = apply(s, { type: 'setPlan', length: 50, at: 0 });
    expect(s.plan).toEqual({ habit: 'h2', hour: 'Moon', length: 50 });
    s = apply(s, { type: 'setPlan', habit: 'h1', length: 'untimed', at: 0 });
    expect(s.plan).toEqual({ habit: 'h1', hour: 'Moon', length: 'untimed' });
    expect(plannedBegin(s)).toEqual({ habit: 'h1', minutes: null });
  });

  it('is refused outside tending', () => {
    const focusing = apply(hived(), { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    expect(apply(focusing, { type: 'setPlan', habit: 'h2', length: 90, at: 0 })).toBe(focusing);
  });

  it('is refused for an unknown or archived habit, or a length out of bounds', () => {
    const s = hived();
    expect(apply(s, { type: 'setPlan', habit: 'h9', at: 0 })).toBe(s);
    expect(apply(s, { type: 'setPlan', length: 9, at: 0 })).toBe(s);
    expect(apply(s, { type: 'setPlan', length: 12.5, at: 0 })).toBe(s);
    const archived = apply(s, { type: 'archiveHabit', habit: 'h2', at: 0 });
    expect(apply(archived, { type: 'setPlan', habit: 'h2', at: 0 })).toBe(archived);
  });

  it('is kept across a save and reload', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(apply(hived(), { type: 'setPlan', habit: 'h2', length: 90, at: 0 }));
    expect(createSaveStore(storage).load()!.plan).toEqual({ habit: 'h2', hour: 'Moon', length: 90 });
  });
});
