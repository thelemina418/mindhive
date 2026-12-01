import { describe, expect, it } from 'vitest';
import { advanceTo, apply, initialState, pastPlanSeconds, plannedEndReached, reveal, type GameState } from './engine';
import { startFocus } from './focus.test-helper';

/** The opening hive with Sol on A, next to the Heart: 2 qi/s drained 20%, 1.6 honey/s. */
const hived = (): GameState => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

const MIN = 60_000;

/** A session of `minutes` begun at 0, with the clock started at 0, overrun on or off. */
const focusing = (minutes = 25, overrun = true): GameState =>
  advanceTo(startFocus(apply(hived(), { type: 'setOverrun', on: overrun, at: 0 }), 0, minutes), 0);

describe('the planned end', () => {
  it('is reached once the running time meets the plan', () => {
    expect(plannedEndReached(advanceTo(focusing(), 24 * MIN))).toBe(false);
    expect(plannedEndReached(advanceTo(focusing(), 25 * MIN))).toBe(true);
  });

  it('is pushed back by a pause', () => {
    let s = advanceTo(focusing(), 10 * MIN);
    s = apply(s, { type: 'pause', at: 10 * MIN });
    s = advanceTo(s, 20 * MIN);
    s = apply(s, { type: 'resume', at: 20 * MIN });
    expect(plannedEndReached(advanceTo(s, 34 * MIN))).toBe(false);
    expect(plannedEndReached(advanceTo(s, 35 * MIN))).toBe(true);
  });

  it('is never reached by an untimed session, nor outside focus', () => {
    expect(plannedEndReached(advanceTo(advanceTo(startFocus(hived(), 0, null as unknown as number), 0), 60 * MIN))).toBe(false);
    expect(plannedEndReached(initialState())).toBe(false);
  });
});

describe('overrun', () => {
  it('is on in a new game', () => {
    expect(initialState().overrun).toBe(true);
  });

  it('keeps a planned session running past its plan, counting the time past it', () => {
    const s = advanceTo(focusing(), 40 * MIN);
    expect(s.session.mode).toBe('focus');
    expect(s.credited).toBe(40 * 60);
    expect(pastPlanSeconds(s)).toBe(15 * 60);
  });

  it('counts nothing past the plan before it is reached', () => {
    expect(pastPlanSeconds(advanceTo(focusing(), 10 * MIN))).toBe(0);
  });

  it('ends the session at the longest session allowed, as End would, crediting all of it and banking its breather', () => {
    const s = advanceTo(focusing(), 300 * MIN);
    expect(s.session).toMatchObject({ mode: 'tending', since: 180 * MIN });
    expect(s.credited).toBe(180 * 60);
    expect(s.report).toMatchObject({ kind: 'session', credited: 180 * 60 });
    expect(s.banked).toBe(900);
  });

  it('banks the breather for all the time run when End is pressed in overrun', () => {
    const s = apply(advanceTo(focusing(25), 60 * MIN), { type: 'endFocus', at: 60 * MIN });
    expect(s.report).toMatchObject({ credited: 3600 });
    expect(s.banked).toBe(720);
  });

  it('turned off, ends a planned session at its plan', () => {
    const s = advanceTo(focusing(25, false), 40 * MIN);
    expect(s.session).toMatchObject({ mode: 'tending', since: 25 * MIN });
    expect(s.credited).toBe(1500);
  });

  it('is kept across a swarm', () => {
    const off = apply(reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'] }), { type: 'setOverrun', on: false, at: 0 });
    expect(off.overrun).toBe(false);
    const swarmed = apply(off, { type: 'swarm', at: 0 });
    expect(swarmed.swarms).toBe(1);
    expect(swarmed.overrun).toBe(false);
  });
});
