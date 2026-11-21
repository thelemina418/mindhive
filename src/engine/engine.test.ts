import { describe, expect, it } from 'vitest';
import { advance, apply, initialState, type GameState } from './engine';
import { D, eq, fmt, gt } from '../num/num';

/** A state that already holds some honey, reached only through the public API. */
function withHoney(): GameState {
  let s = apply(initialState(), { type: 'beginFlow', at: 0 });
  s = advance(s, 100, 'flow');
  return apply(s, { type: 'endFlow', at: 100_000 });
}

describe('advance', () => {
  it('leaves every resource unchanged for an hour of tending', () => {
    const s = withHoney();
    const after = advance(s, 3600, 'tending');
    expect(after).toEqual(s);
  });

  it('raises honey during flow by the seconds passed', () => {
    const s = apply(initialState(), { type: 'beginFlow', at: 0 });
    expect(fmt(advance(s, 90, 'flow').honey)).toBe('90');
  });

  it('gives the same result for one call as for several that add up to it', () => {
    const s = apply(initialState(), { type: 'beginFlow', at: 0 });
    const once = advance(s, 3000, 'flow');
    let split = s;
    for (const gap of [0.016, 1.5, 998.484, 1000, 999, 1]) split = advance(split, gap, 'flow');
    expect(eq(split.honey, once.honey)).toBe(true);
  });

  it('produces during a breather, at a rate distinct from flow', () => {
    const s = initialState();
    const breather = advance(s, 60, 'breather').honey;
    const flow = advance(s, 60, 'flow').honey;
    expect(gt(breather, 0)).toBe(true);
    expect(eq(breather, flow)).toBe(false);
  });

  it('is not driven by the number of calls', () => {
    const s = apply(initialState(), { type: 'beginFlow', at: 0 });
    let many = s;
    for (let i = 0; i < 1000; i++) many = advance(many, 0, 'flow');
    expect(eq(many.honey, s.honey)).toBe(true);
  });
});

describe('apply', () => {
  it('Begin flow enters flow at the given wall-clock time', () => {
    const s = apply(initialState(), { type: 'beginFlow', at: 1_700_000_000_000 });
    expect(s.session).toEqual({ mode: 'flow', since: 1_700_000_000_000 });
  });

  it('End flow returns to tending and keeps the honey made', () => {
    const s = withHoney();
    expect(s.session).toEqual({ mode: 'tending', since: 100_000 });
    expect(fmt(s.honey)).toBe('100');
  });

  it('never mutates the state it is given', () => {
    const before = withHoney();
    const snapshot = JSON.stringify(before);
    apply(before, { type: 'beginFlow', at: 200_000 });
    advance(before, 50, 'flow');
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe('GameState', () => {
  it('is plain data whose economy values are Decimals', () => {
    const Decimal = D(0).constructor;
    const s = advance(apply(initialState(), { type: 'beginFlow', at: 0 }), 5, 'flow');
    const check = (v: unknown, path: string): void => {
      if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) return;
      if (v instanceof Decimal) return;
      expect(typeof v, path).toBe('object');
      expect(Object.getPrototypeOf(v), path).toBe(Object.prototype);
      for (const [k, child] of Object.entries(v as object)) check(child, `${path}.${k}`);
    };
    check(s, 'state');
    expect(s.honey).toBeInstanceOf(Decimal);
  });
});
