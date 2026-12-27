import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, elapsedSeconds, initialState, plannedBreather, remainingSeconds, sessionBreather, type GameState } from './engine';
import { acted, focusing, habited, hiddenAt } from './cadence.test-helper';

const MIN = 60_000;

describe('time passing', () => {
  it('changes nothing in tending but the clock (spec 01)', () => {
    const s = habited();
    expect(advance(s, 3600, 'tending')).toBe(s);
    expect(advanceTo(s, 3_600_000)).toEqual({ ...s, clock: 3_600_000 });
  });

  it('credits visible focus to ☉ and to the habit’s planet', () => {
    const s = advanceTo(focusing(25), 10 * MIN);
    expect(s.credited).toBe(600);
    expect(s.planetTime).toEqual({ Sun: 600, Moon: 600 });
  });

  it('credits a session given to ☉, labelled or not, to ☉ alone, once', () => {
    expect(advanceTo(focusing(25, null), 10 * MIN).planetTime).toEqual({ Sun: 600 });
    const sun = acted(advanceTo(initialState(), 0), { type: 'createHabit', name: 'Study', planet: 'Sun', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: 'h1', minutes: 25, at: 0 });
    expect(advanceTo(sun, 10 * MIN).planetTime).toEqual({ Sun: 600 });
  });

  it('never runs backwards, and a negative or non-finite step changes nothing', () => {
    const s = advanceTo(focusing(25), 5 * MIN);
    expect(advanceTo(s, MIN)).toBe(s);
    expect(advance(s, -10, 'focus')).toBe(s);
    expect(advance(s, Infinity, 'focus')).toBe(s);
  });

  it('gives the same result for many advanceTo calls as for one', () => {
    let many = focusing(25);
    for (let t = 7_000; t <= 40 * MIN; t += 7_000) many = advanceTo(many, t);
    many = advanceTo(many, 40 * MIN);
    // The Grimoire records what appeared at each call (`noteConcepts`): the front stalled at a call in the middle, before Lilith's cell fell, is flagged only there. Play itself is the same.
    expect({ ...many, grimoire: null }).toEqual({ ...advanceTo(focusing(25), 40 * MIN), grimoire: null });
  });
});

describe('a focus session', () => {
  it('counts down its plan with trusted and held time', () => {
    const s = advanceTo(focusing(25), 5 * MIN);
    expect(elapsedSeconds(s)).toBe(300);
    expect(remainingSeconds(s)).toBe(20 * 60);
  });

  it('ends by itself at its plan with Overrun off, settled like End', () => {
    const off = acted(focusing(25), { type: 'setOverrun', on: false, at: 0 });
    const s = advanceTo(off, 60 * MIN);
    expect(s.session.mode).toBe('tending');
    expect(s.credited).toBe(25 * 60);
    expect(s.report).toMatchObject({ kind: 'session', habit: 'h1', planet: 'Moon', credited: 1500, breather: 300 });
    expect(s.history).toEqual([{ kind: 'session', at: 25 * MIN, start: 0, habit: 'h1', planet: 'Moon', credited: 1500 }]);
    expect(s.banked).toBe(300);
  });

  it('runs on past its plan with Overrun on, to the longest session allowed', () => {
    const s = advanceTo(focusing(25), 200 * MIN);
    expect(s.session.mode).toBe('tending');
    expect(s.credited).toBe(180 * 60);
  });

  it('ends an untimed session by itself at 180 minutes', () => {
    const s = advanceTo(focusing(null), 200 * MIN);
    expect(s.session.mode).toBe('tending');
    expect(s.credited).toBe(180 * 60);
  });

  it('passes no time while paused, and runs on from where it stopped', () => {
    let s = acted(advanceTo(focusing(25), 5 * MIN), { type: 'pause', at: 5 * MIN });
    s = advanceTo(s, 30 * MIN);
    expect(s.credited).toBe(300);
    expect(remainingSeconds(s)).toBe(20 * 60);
    s = advanceTo(acted(s, { type: 'resume', at: 30 * MIN }), 32 * MIN);
    expect(s.credited).toBe(420);
  });

  it('banks a breather of a fifth of its credited time, up to 15 minutes, and none under 10 minutes (#528)', () => {
    const ended = (minutes: number) => acted(advanceTo(focusing(null), minutes * MIN), { type: 'endFocus', at: minutes * MIN }).banked;
    expect(ended(9)).toBeNull();
    expect(ended(10)).toBe(120);
    expect(ended(12)).toBe(144);
    expect(ended(25)).toBe(300);
    expect(ended(50)).toBe(600);
    expect(ended(100)).toBe(900);
  });

  it('keeps a banked breather when a later session banks none, and replaces it with a newer one', () => {
    let s = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });
    s = acted(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 50 * MIN });
    s = acted(advanceTo(s, 55 * MIN), { type: 'endFocus', at: 55 * MIN }, { type: 'dismiss', at: 55 * MIN });
    expect(s.banked).toBe(600);
    s = acted(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 55 * MIN });
    s = acted(advanceTo(s, 80 * MIN), { type: 'endFocus', at: 80 * MIN });
    expect(s.banked).toBe(300);
  });

  it('estimates the breather a plan banks, an untimed one once it has run 10 minutes', () => {
    expect(plannedBreather(50)).toEqual({ banks: 600 });
    expect(plannedBreather(null)).toEqual({ after: 600 });
    expect(plannedBreather(null, 1200)).toEqual({ banks: 240 });
    expect(sessionBreather(advanceTo(focusing(25), MIN))).toEqual({ banks: 300 });
    expect(sessionBreather(habited())).toBeNull();
  });
});

describe('away time', () => {
  it('counts hidden time before the plan as working: credited at once, no report owed', () => {
    const s = advanceTo(hiddenAt(focusing(25), MIN), 20 * MIN);
    expect(s.credited).toBe(1200);
    expect(s.session.provisional.seconds).toBe(0);
  });

  it('holds hidden time past the plan, neither credited nor played, until the report is answered', () => {
    const s = acted(advanceTo(hiddenAt(focusing(25), MIN), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });
    expect(s.credited).toBe(1500);
    expect(s.honesty).toEqual({ seconds: 900, planets: { Moon: 900 } });
    expect(s.history).toEqual([]);
    expect(apply(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 40 * MIN })).toBe(s);
  });

  it('credits the held time when answered Working, in the report, the banking and the history', () => {
    const owed = acted(advanceTo(hiddenAt(focusing(25), MIN), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });
    const s = acted(owed, { type: 'answerHonesty', working: true, at: 40 * MIN });
    expect(s.credited).toBe(2400);
    expect(s.planetTime).toEqual({ Sun: 2400, Moon: 2400 });
    expect(s.report).toMatchObject({ credited: 2400, breather: 480 });
    expect(s.history).toEqual([{ kind: 'session', at: 40 * MIN, start: 0, habit: 'h1', planet: 'Moon', credited: 2400 }]);
  });

  it('drops the held time when answered Not working, leaving the game as before the hidden stretch', () => {
    const owed = acted(advanceTo(hiddenAt(focusing(25), MIN), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });
    const s = acted(owed, { type: 'answerHonesty', working: false, at: 40 * MIN });
    expect(s.credited).toBe(1500);
    expect(s.planetTime).toEqual({ Sun: 1500, Moon: 1500 });
    expect(s.honesty).toBeNull();
    expect(s.history).toEqual([{ kind: 'session', at: 40 * MIN, start: 0, habit: 'h1', planet: 'Moon', credited: 1500 }]);
  });

  it('counts an untimed session’s hidden stretch of 29 minutes as working', () => {
    const s = acted(advanceTo(hiddenAt(focusing(null), MIN), 30 * MIN), { type: 'show', at: 30 * MIN });
    expect(s.credited).toBe(1800);
    expect(s.session.provisional.seconds).toBe(0);
  });

  it('holds the whole of an untimed session’s hidden stretch of 31 minutes', () => {
    const s = acted(advanceTo(hiddenAt(focusing(null), MIN), 32 * MIN), { type: 'show', at: 32 * MIN });
    expect(s.credited).toBe(60);
    expect(s.session.provisional.seconds).toBe(31 * 60);
  });

  it('judges each stretch on its own', () => {
    let s = acted(advanceTo(hiddenAt(focusing(null), MIN), 21 * MIN), { type: 'show', at: 21 * MIN });
    s = acted(advanceTo(hiddenAt(s, 22 * MIN), 42 * MIN), { type: 'show', at: 42 * MIN });
    expect(s.session.provisional.seconds).toBe(0);
    expect(s.credited).toBe(42 * 60);
  });

  it('holds a long stretch still hidden at End, and counts a short one as working', () => {
    const long = acted(advanceTo(hiddenAt(focusing(null), MIN), 40 * MIN), { type: 'endFocus', at: 40 * MIN });
    expect(long.honesty?.seconds).toBe(39 * 60);
    const short = acted(advanceTo(hiddenAt(focusing(null), MIN), 10 * MIN), { type: 'endFocus', at: 10 * MIN });
    expect(short.honesty).toBeNull();
    expect(short.credited).toBe(600);
  });
});

describe('a breather', () => {
  /** A 50-minute session ended and its report closed, its 10-minute breather banked. */
  // On no habit: ☽ stays at level 0, and the breather plays at its one rate.
  const banked = (): GameState => acted(advanceTo(focusing(50, null), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });

  it('takes the banked length, and credits no focus time', () => {
    const s = acted(banked(), { type: 'takeBreather', at: 50 * MIN });
    expect(s.session.mode).toBe('breather');
    expect(s.breather).toEqual({ length: 600, elapsed: 0 });
    expect(s.banked).toBeNull();
    expect(advanceTo(s, 55 * MIN).credited).toBe(3000);
  });

  it('is refused with nothing banked, outside tending, or with a report owed', () => {
    expect(apply(habited(), { type: 'takeBreather', at: 0 })).toEqual(habited());
    const inFocus = acted(banked(), { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 50 * MIN });
    expect(apply(inFocus, { type: 'takeBreather', at: 50 * MIN })).toBe(inFocus);
  });

  it('ends by itself in one large gap, and joins the history', () => {
    const s = advanceTo(acted(banked(), { type: 'takeBreather', at: 50 * MIN }), 120 * MIN);
    expect(s.session.mode).toBe('tending');
    expect(s.report).toMatchObject({ kind: 'breather', at: 60 * MIN, seconds: 600 });
    expect(s.history.at(-1)).toEqual({ kind: 'breather', at: 60 * MIN, seconds: 600 });
  });

  it('left early, pays only the time it ran', () => {
    const s = acted(advanceTo(acted(banked(), { type: 'takeBreather', at: 50 * MIN }), 55 * MIN), { type: 'endBreather', at: 55 * MIN });
    expect(s.history.at(-1)).toEqual({ kind: 'breather', at: 55 * MIN, seconds: 300 });
  });

  it('of 10 minutes plays 20 minutes of the hive (spec 03, Acceptance)', () => {
    const before = banked().hive.played;
    const s = advanceTo(acted(banked(), { type: 'takeBreather', at: 50 * MIN }), 120 * MIN);
    expect(s.hive.played - before).toBe(20 * 60);
  });

  it('left early, plays the hive for the time elapsed only, and nothing after', () => {
    const before = banked().hive.played;
    const left = acted(advanceTo(acted(banked(), { type: 'takeBreather', at: 50 * MIN }), 54 * MIN), { type: 'endBreather', at: 54 * MIN });
    expect(left.hive.played - before).toBe(8 * 60);
    expect(advanceTo(left, 120 * MIN).hive).toEqual(left.hive);
  });

  it('skipped, is forfeited and tending goes on', () => {
    const s = acted(banked(), { type: 'skipBreather', at: 50 * MIN });
    expect(s.banked).toBeNull();
    expect(s.session.mode).toBe('tending');
  });
});
