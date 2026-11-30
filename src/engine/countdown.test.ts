import { describe, expect, it } from 'vitest';
import { advanceTo, apply, initialState, readyToTend, remainingSeconds, remainingSigils, type GameState } from './engine';
import { eq } from './num';
import { startFocus } from './focus.test-helper';

/** The opening hive with Sol on A, next to the Heart: 2 qi/s drained 20%, 1.6 honey/s. */
const hived = (): GameState => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

/** A session of `minutes` begun at 0, with the clock started at 0. */
const focusing = (minutes = 25) => advanceTo(startFocus(hived(), 0, minutes), 0);

const MIN = 60_000;

describe('the countdown', () => {
  it('is the planned length while nothing has passed', () => {
    expect(remainingSeconds(focusing())).toBe(1500);
    expect(remainingSeconds(focusing(50))).toBe(3000);
  });

  it('runs down with trusted time', () => {
    expect(remainingSeconds(advanceTo(focusing(), 6 * MIN))).toBe(1140);
  });

  it('runs down with provisional time too', () => {
    let s = advanceTo(focusing(), 5 * MIN);
    s = apply(s, { type: 'hide', at: 5 * MIN });
    s = advanceTo(s, 15 * MIN);
    expect(remainingSeconds(s)).toBe(600);
  });

  it('is zero outside focus', () => {
    expect(remainingSeconds(initialState())).toBe(0);
  });
});

describe('auto-end', () => {
  it('ends a 25-minute session by itself after exactly 25 credited minutes in one advanceTo', () => {
    const s = advanceTo(focusing(), 40 * MIN);
    expect(s.session).toMatchObject({ mode: 'tending', since: 25 * MIN });
    expect(s.credited).toBe(1500);
    expect(eq(s.honey, 2400)).toBe(true);
    expect(s.clock).toBe(40 * MIN);
  });

  it('gives the same result for many advanceTo calls as for one', () => {
    const once = advanceTo(focusing(), 40 * MIN);
    let many = focusing();
    for (let at = 7_000; at <= 40 * MIN; at += 7_000) many = advanceTo(many, at);
    many = advanceTo(many, 40 * MIN);
    expect(many.session).toEqual(once.session);
    expect(many.credited).toBe(1500);
    expect(eq(many.honey, once.honey)).toBe(true);
  });

  it('ends at the planned end when a gap lands on it exactly', () => {
    const s = advanceTo(focusing(), 25 * MIN);
    expect(s.session).toMatchObject({ mode: 'tending', since: 25 * MIN });
    expect(s.credited).toBe(1500);
  });

  it('owes honesty for no more than the planned length after a hidden or closed tab', () => {
    let s = advanceTo(focusing(), 5 * MIN);
    s = apply(s, { type: 'hide', at: 5 * MIN });
    s = advanceTo(s, 8 * 60 * MIN);
    expect(s.session.mode).toBe('tending');
    expect(s.credited).toBe(300);
    expect(s.honesty?.awaySeconds).toBe(1200);
    expect(eq(s.honesty!.held, 1920)).toBe(true);
  });

  it('settles like End: a report, a history entry and a 5-minute breather banked', () => {
    const auto = advanceTo(focusing(), 40 * MIN);
    expect(auto.report).toMatchObject({ at: 25 * MIN, credited: 1500 });
    expect(auto.history).toEqual([{ kind: 'session', at: 25 * MIN, habit: 'h1', credited: 1500, honey: auto.report!.honey }]);
    expect(eq(auto.report!.honey, 2400)).toBe(true);
    expect(auto.banked).toBe(300);
  });

  it('End still ends the session early', () => {
    const s = apply(advanceTo(focusing(), 10 * MIN), { type: 'endFocus', at: 10 * MIN });
    expect(s.session).toMatchObject({ mode: 'tending', since: 10 * MIN });
    expect(s.credited).toBe(600);
  });
});

describe('readyToTend', () => {
  it('counts the opening allowance, ☉ 1 and ☽ 1, as 2 while nothing is placed', () => {
    expect(readyToTend(initialState())).toBe(2);
  });

  it('counts only the glyphs still unplaced', () => {
    expect(readyToTend(hived())).toBe(1);
    expect(readyToTend(apply(hived(), { type: 'place', variety: 'Luna', cell: { q: 2, r: 0 }, at: 0 }))).toBe(0);
  });

  it('counts an unplaced Conduit, and stops counting it once placed', () => {
    const s = initialState();
    const granted: GameState = { ...s, hive: { ...s.hive, allowance: { ...s.hive.allowance, sigils: { Conduit: 1 } } } };
    expect(readyToTend(granted)).toBe(3);
    expect(remainingSigils(granted, 'Conduit')).toBe(1);
    const placed = apply(granted, { type: 'placeSigil', sigil: 'Conduit', cell: { q: 1, r: 0 }, at: 0 });
    expect(readyToTend(placed)).toBe(2);
    expect(remainingSigils(placed, 'Conduit')).toBe(0);
  });
});

describe('pause and resume', () => {
  /** 5 minutes of focus, then paused at 5 minutes. */
  const paused = () => apply(advanceTo(focusing(), 5 * MIN), { type: 'pause', at: 5 * MIN });

  it('credits nothing, produces nothing and freezes the countdown while paused', () => {
    const before = paused();
    const s = advanceTo(before, 65 * MIN);
    expect(s.credited).toBe(300);
    expect(eq(s.honey, before.honey)).toBe(true);
    expect(remainingSeconds(s)).toBe(1200);
    expect(s.session.mode).toBe('focus');
  });

  it('counts no honey into the session while paused', () => {
    const before = paused();
    expect(eq(advanceTo(before, 65 * MIN).session.made, before.session.made)).toBe(true);
  });

  it('builds no provisional time while paused and hidden', () => {
    let s = apply(paused(), { type: 'hide', at: 5 * MIN });
    s = advanceTo(s, 65 * MIN);
    expect(s.session.provisional.awaySeconds).toBe(0);
    expect(apply(s, { type: 'endFocus', at: 65 * MIN }).honesty).toBeNull();
  });

  it('runs on from where it stopped after resume', () => {
    let s = advanceTo(paused(), 65 * MIN);
    s = apply(s, { type: 'resume', at: 65 * MIN });
    s = advanceTo(s, 70 * MIN);
    expect(s.credited).toBe(600);
    expect(remainingSeconds(s)).toBe(900);
    s = advanceTo(s, 200 * MIN);
    expect(s.session).toMatchObject({ mode: 'tending', since: 85 * MIN });
    expect(s.credited).toBe(1500);
  });

  it('records whether the session is paused', () => {
    expect(focusing().session.paused).toBe(false);
    expect(paused().session.paused).toBe(true);
    expect(apply(paused(), { type: 'resume', at: 5 * MIN }).session.paused).toBe(false);
    expect(apply(paused(), { type: 'endFocus', at: 5 * MIN }).session.paused).toBe(false);
  });

  it('changes nothing outside focus, or when already paused or running', () => {
    const tending = initialState();
    expect(apply(tending, { type: 'pause', at: 0 })).toBe(tending);
    expect(apply(tending, { type: 'resume', at: 0 })).toBe(tending);
    const breather: GameState = { ...tending, session: { ...tending.session, mode: 'breather' } };
    expect(apply(breather, { type: 'pause', at: 0 })).toBe(breather);
    const p = paused();
    expect(apply(p, { type: 'pause', at: 5 * MIN })).toBe(p);
    const running = focusing();
    expect(apply(running, { type: 'resume', at: 0 })).toBe(running);
  });
});
