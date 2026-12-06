import { describe, expect, it } from 'vitest';
import { acted, habited } from './cadence.test-helper';
import { focusingPlanned, saved } from './plan-edits.test-helper';
import { advance, advanceTo, allowance, apply, permits, planReadout, showsStrength, strengthReadout, type GameState } from './engine';

const MIN = 60_000;
const AT = 50 * MIN;

/** `state` with an allowance point bought at `at`. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyPoint', at });

describe('buying an allowance point (spec 05, Engine)', () => {
  it('pays 1 500 honey for the first point and raises the allowance from 3 to 4', () => {
    const s = saved(50);
    const bought = buy(s);
    expect(bought.strength.points).toBe(1);
    expect(s.honey.sub(bought.honey).toNumber()).toBe(1500);
    expect(allowance(bought)).toEqual({ used: 0, total: 4 });
    expect(planReadout(bought).allowance).toBe('0 of 4');
  });
});

describe('the allowance point’s price and waits (spec 05, Engine)', () => {
  it('prices each point at 1 500 × 3^bought: the second costs 4 500, more than 3 694 saved can pay after the first', () => {
    const once = buy(saved(50));
    expect(permits(once, { type: 'buyPoint' })).toEqual({ refused: true });
    expect(apply(once, { type: 'buyPoint', at: AT })).toBe(once);
  });

  it('is refused while the honey doesn’t cover the price', () => {
    // Twenty minutes make under 1 500 honey.
    const s = saved(20);
    expect(s.honey.toNumber()).toBeLessThan(1500);
    expect(permits(s, { type: 'buyPoint' })).toEqual({ refused: true });
  });

  it('waits for the end of focus and of a breather', () => {
    const rich = saved(50);
    const inFocus = acted(rich, { type: 'beginFocus', habit: 'h1', minutes: 25, at: AT });
    expect(permits(inFocus, { type: 'buyPoint' })).toEqual({ waits: 'focus' });
    expect(apply(inFocus, { type: 'buyPoint', at: AT })).toBe(inFocus);
    const breathing = acted(rich, { type: 'takeBreather', at: AT });
    expect(permits(breathing, { type: 'buyPoint' })).toEqual({ waits: 'breather' });
  });

  it('leaves the allowance and honey as they were through an hour of tending', () => {
    const s = buy(saved(50));
    const later = advance(advanceTo(s, AT + 60 * MIN), 3600, 'tending');
    expect(allowance(later)).toEqual(allowance(s));
    expect(later.strength).toEqual(s.strength);
    expect(later.honey.eq(s.honey)).toBe(true);
  });
});

const WAITED = 120 * MIN;

/** A fresh game's plan `comb · comb · comb · comb` played 2 hours: three combs stand, the fourth waits on points, honey piled. */
function waiting(): GameState {
  const s = advanceTo(focusingPlanned(habited(), ['comb', 'comb', 'comb', 'comb'], 120), WAITED);
  return acted(s, { type: 'endFocus', at: WAITED }, { type: 'dismiss', at: WAITED });
}

describe('a bought point in play (spec 05, Engine)', () => {
  it('lets a plan waiting on points deploy its next kind in the next played second', () => {
    const s = waiting();
    const at = WAITED;
    expect(allowance(s)).toEqual({ used: 3, total: 3 });
    expect(s.hive.deployed.comb).toBe(3);
    const bought = buy(s, at);
    const played = advanceTo(acted(bought, { type: 'beginFocus', habit: 'h1', minutes: 25, at }), at + 1000);
    expect(played.hive.deployed.comb).toBe(4);
    expect(allowance(played)).toEqual({ used: 4, total: 4 });
    // Without the point, the same second deploys nothing.
    const plain = advanceTo(acted(s, { type: 'beginFocus', habit: 'h1', minutes: 25, at }), at + 1000);
    expect(plain.hive.deployed.comb).toBe(3);
  });
});

describe('the allowance point’s readout (spec 05, Engine)', () => {
  it('reads the points bought, the next one’s price and whether the honey covers it', () => {
    const s = saved(50);
    expect(strengthReadout(s).point).toEqual({ bought: 0, price: 1500, affordable: true });
    expect(strengthReadout(buy(s)).point).toEqual({ bought: 1, price: 4500, affordable: false });
  });

  it('keeps strength shown once a point is bought, though the honey left covers nothing', () => {
    // Thirty minutes make about 1 680 honey: a point leaves under 500.
    const bought = buy(saved(30), 30 * MIN);
    expect(bought.honey.toNumber()).toBeLessThan(500);
    expect(showsStrength(bought)).toBe(true);
  });
});
