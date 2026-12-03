import { describe, expect, it } from 'vitest';
import { advance, apply, initialState, type GameState } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';
import { aside } from './target.test-helper';

/** The opening hive with Sol on A, next to the Heart: 2 qi/s drained 20%, 1.6 honey/s, its target taking nothing (so each report's conquest gains 0). */
const hived = (): GameState => aside(apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }));

/** A fully visible focus session of `minutes` credited minutes, ended at its last second. */
function visibleSession(minutes: number, from: GameState = hived()): GameState {
  let s = startFocus(from, 0, Math.max(10, minutes));
  s = advance(s, minutes * 60, 'focus');
  return apply(s, { type: 'endFocus', at: minutes * 60_000 });
}

describe('the end of a session', () => {
  it('records a report of the credited time, honey made and banked breather', () => {
    const s = visibleSession(50);
    expect(s.report).toEqual({ kind: 'session', at: 3_000_000, start: 0, habit: 'h1', hour: 'Moon', planet: 'Moon', credited: 3000, honey: D(4800), stone: 0, breather: 600, conquest: { gained: 0, conquered: [], unsealed: [] } });
    expect(s.honesty).toBeNull();
  });

  it.each([
    [9, null],
    [10, 300],
    [50, 600],
    [90, 900],
  ])('banks for %i credited minutes a breather of %s seconds', (minutes, seconds) => {
    const s = visibleSession(minutes);
    expect(s.banked).toBe(seconds);
    expect(s.report).toMatchObject({ breather: seconds });
  });

  it('replaces a banked breather with a newer one, and keeps it through beginFocus', () => {
    const first = visibleSession(90);
    expect(first.banked).toBe(900);
    const second = visibleSession(50, first);
    expect(second.banked).toBe(600);
    expect(startFocus(second, 4_000_000).banked).toBe(600);
  });

  it('keeps a banked breather when a later session banks none', () => {
    expect(visibleSession(9, visibleSession(50)).banked).toBe(600);
  });

  it('appends one history entry per ended session, with its habit, credited seconds and honey', () => {
    const s = visibleSession(25, visibleSession(50));
    expect(s.history).toEqual([
      { kind: 'session', at: 3_000_000, start: 0, habit: 'h1', hour: 'Moon', credited: 3000, honey: D(4800) },
      { kind: 'session', at: 1_500_000, start: 0, habit: 'h1', hour: 'Moon', credited: 1500, honey: D(2400) },
    ]);
  });

  it('is shown once: dismiss or the next beginFocus clears the report', () => {
    const s = visibleSession(50);
    expect(apply(s, { type: 'dismiss', at: 1 }).report).toBeNull();
    expect(startFocus(s, 4_000_000).report).toBeNull();
  });

  describe('with hidden time', () => {
    /** A 30-minute session: 30 min visible, then 20 min hidden past the plan, then End focus. */
    function owing(): GameState {
      let s = startFocus(hived(), 0, 30);
      s = advance(s, 1800, 'focus');
      s = apply(s, { type: 'hide', at: 1_800_000 });
      s = advance(s, 1200, 'focus');
      s = apply(s, { type: 'show', at: 3_000_000 });
      return apply(s, { type: 'endFocus', at: 3_000_000 });
    }

    it('settles nothing until the honesty report is answered', () => {
      const s = owing();
      expect(s.honesty?.awaySeconds).toBe(1200);
      expect(s.history).toEqual([]);
      expect(s.banked).toBeNull();
      // The report cannot be dismissed before the honesty report is answered.
      expect(apply(s, { type: 'dismiss', at: 1 })).toBe(s);
    });

    it('Working credits the away time in the summary, the banking and the history', () => {
      const s = apply(owing(), { type: 'answerHonesty', working: true, at: 3_100_000 });
      expect(s.report).toEqual({ kind: 'session', at: 3_000_000, start: 0, habit: 'h1', hour: 'Moon', planet: 'Moon', credited: 3000, honey: D(4800), stone: 0, breather: 600, conquest: { gained: 0, conquered: [], unsealed: [] } });
      expect(s.banked).toBe(600);
      expect(s.history).toEqual([{ kind: 'session', at: 3_000_000, start: 0, habit: 'h1', hour: 'Moon', credited: 3000, honey: D(4800) }]);
    });

    it('Not working excludes the away time', () => {
      const s = apply(owing(), { type: 'answerHonesty', working: false, at: 3_100_000 });
      expect(s.report).toEqual({ kind: 'session', at: 3_000_000, start: 0, habit: 'h1', hour: 'Moon', planet: 'Moon', credited: 1800, honey: D(2880), stone: 0, breather: 360, conquest: { gained: 0, conquered: [], unsealed: [] } });
      expect(s.banked).toBe(360);
      expect(s.history).toEqual([{ kind: 'session', at: 3_000_000, start: 0, habit: 'h1', hour: 'Moon', credited: 1800, honey: D(2880) }]);
    });
  });
});
