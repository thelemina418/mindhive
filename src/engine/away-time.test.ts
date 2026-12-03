import { describe, expect, it } from 'vitest';
import { advanceTo, apply, initialState, type GameState } from './engine';
import { eq } from './num';
import { startFocus } from './focus.test-helper';
import { aside } from './target.test-helper';

/** The opening hive with Sol on A, next to the Heart: 2 qi/s drained 20%, 1.6 honey/s. */
const hived = (): GameState => aside(apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }));

const MIN = 60_000;

/** A session begun at 0 (`minutes` null for untimed), with the clock started at 0. */
const focusing = (minutes: number | null): GameState => advanceTo(startFocus(hived(), 0, minutes as number), 0);

/** `s` hidden from `from` to `to` (ms), in small steps as a hidden tab's timer would run, then shown. */
function hidden(s: GameState, from: number, to: number): GameState {
  let h = apply(advanceTo(s, from), { type: 'hide', at: from });
  for (let at = from; at <= to; at += 10_000) h = advanceTo(h, at);
  return apply(advanceTo(h, to), { type: 'show', at: to });
}

const end = (s: GameState, at: number) => apply(advanceTo(s, at), { type: 'endFocus', at });

describe('away time in a planned session', () => {
  it('counts hidden time before the plan as working: credited at once, no prompt', () => {
    const s = end(hidden(focusing(50), 5 * MIN, 40 * MIN), 45 * MIN);
    expect(s.honesty).toBeNull();
    expect(s.credited).toBe(45 * 60);
    expect(s.report).toMatchObject({ credited: 45 * 60 });
  });

  it('holds hidden time past the plan for the honesty report', () => {
    const s = end(hidden(focusing(25), 5 * MIN, 40 * MIN), 40 * MIN);
    expect(s.honesty?.awaySeconds).toBe(15 * 60);
    expect(eq(s.honesty!.held, 15 * 60 * 1.6)).toBe(true);
    expect(s.credited).toBe(25 * 60);
  });

  it('credits the held time past the plan when answered Working', () => {
    const s = apply(end(hidden(focusing(25), 5 * MIN, 40 * MIN), 40 * MIN), { type: 'answerHonesty', working: true, at: 41 * MIN });
    expect(s.credited).toBe(40 * 60);
    expect(s.report).toMatchObject({ credited: 40 * 60 });
  });

  it('holds what a closed tab missed past the plan, however long the gap', () => {
    let s = apply(advanceTo(focusing(25), 5 * MIN), { type: 'hide', at: 5 * MIN });
    s = advanceTo(s, 8 * 60 * MIN);
    expect(s.session.mode).toBe('tending');
    expect(s.credited).toBe(25 * 60);
    expect(s.honesty?.awaySeconds).toBe(155 * 60);
  });
});

describe('away time in an untimed session', () => {
  it('counts a hidden stretch of 29 minutes as working', () => {
    const s = end(hidden(focusing(null), 5 * MIN, 34 * MIN), 40 * MIN);
    expect(s.honesty).toBeNull();
    expect(s.credited).toBe(40 * 60);
    expect(s.report).toMatchObject({ credited: 40 * 60 });
  });

  it('holds the whole of a hidden stretch of 31 minutes', () => {
    const s = end(hidden(focusing(null), 5 * MIN, 36 * MIN), 40 * MIN);
    expect(s.honesty?.awaySeconds).toBe(31 * 60);
    expect(s.credited).toBe(9 * 60);
  });

  it('judges each stretch on its own', () => {
    let s = hidden(focusing(null), 5 * MIN, 25 * MIN);
    s = hidden(s, 30 * MIN, 50 * MIN);
    s = end(s, 55 * MIN);
    expect(s.honesty).toBeNull();
    expect(s.credited).toBe(55 * 60);
  });

  it('counts a short stretch still hidden at End as working', () => {
    let s = apply(advanceTo(focusing(null), 5 * MIN), { type: 'hide', at: 5 * MIN });
    s = end(advanceTo(s, 20 * MIN), 20 * MIN);
    expect(s.honesty).toBeNull();
    expect(s.credited).toBe(20 * 60);
  });

  it('holds a long stretch still hidden at End', () => {
    let s = apply(advanceTo(focusing(null), 5 * MIN), { type: 'hide', at: 5 * MIN });
    s = end(advanceTo(s, 40 * MIN), 40 * MIN);
    expect(s.honesty?.awaySeconds).toBe(35 * 60);
    expect(s.credited).toBe(5 * 60);
  });
});
