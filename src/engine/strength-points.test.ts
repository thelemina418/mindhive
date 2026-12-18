import { describe, expect, it } from 'vitest';
import { acted, habited } from './cadence.test-helper';
import { focusingPlaced, FOUR_COMBS, saved, savedMore } from './saved.test-helper';
import { alsoHeld } from './ground.test-helper';
import { advance, advanceTo, allowance, apply, buildingsReadout, permits, showsStrength, strengthReadout, type GameState } from './engine';

const MIN = 60_000;
/** Sessions of 150 and 90 minutes saved: about 61 100 honey (☉'s blessing included), enough for the first point. */
const savedRich = (): GameState => savedMore(saved(150), 90);
const AT = 240 * MIN;

/** `state` with an allowance point bought at `at`. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyPoint', at });

describe('buying an allowance point (spec 05, Engine)', () => {
  it('pays 60 000 honey for the first point and raises the allowance from 3 to 4', () => {
    const s = savedRich();
    const bought = buy(s);
    expect(bought.strength.points).toBe(1);
    expect(s.honey.sub(bought.honey).toNumber()).toBe(60000);
    expect(allowance(bought)).toEqual({ used: 0, total: 4 });
    expect(buildingsReadout(bought).allowance).toBe('0 of 4');
  });
});

describe('the allowance point’s price and waits (spec 05, Engine)', () => {
  it('prices each point at 60 000 × 3^bought: the second costs 180 000, more than about 61 100 saved can pay after the first', () => {
    const once = buy(savedRich());
    expect(permits(once, { type: 'buyPoint' })).toEqual({ refused: true });
    expect(apply(once, { type: 'buyPoint', at: AT })).toBe(once);
  });

  it('is refused while the honey doesn’t cover the price', () => {
    // Sessions of 150 and 86 minutes make under 60 000 honey (about 59 700).
    const s = savedMore(saved(150), 86);
    expect(s.honey.toNumber()).toBeLessThan(60000);
    expect(permits(s, { type: 'buyPoint' })).toEqual({ refused: true });
  });

  it('waits for the end of focus and of a breather', () => {
    const rich = savedRich();
    const inFocus = acted(rich, { type: 'beginFocus', habit: 'h1', minutes: 25, at: AT });
    expect(permits(inFocus, { type: 'buyPoint' })).toEqual({ waits: 'focus' });
    expect(apply(inFocus, { type: 'buyPoint', at: AT })).toBe(inFocus);
    const breathing = acted(rich, { type: 'takeBreather', at: AT });
    expect(permits(breathing, { type: 'buyPoint' })).toEqual({ waits: 'breather' });
  });

  it('leaves the allowance and honey as they were through an hour of tending', () => {
    const s = buy(savedRich());
    const later = advance(advanceTo(s, AT + 60 * MIN), 3600, 'tending');
    expect(allowance(later)).toEqual(allowance(s));
    expect(later.strength).toEqual(s.strength);
    expect(later.honey.eq(s.honey)).toBe(true);
  });
});

const WAITED = 120 * MIN;

/**
 * A fresh game, 2,0 held by hand (the hive doesn't take it now, #340), four combs marked and played 1½ hours,
 * then 30 minutes more: three combs stand (the first paid at once from the 160 honey she starts with, two
 * raised as sites), the fourth waits on points, honey piled (about 61 200).
 */
function waiting(): GameState {
  const first = 90 * MIN;
  const s = advanceTo(focusingPlaced(alsoHeld(habited(), '2,0'), FOUR_COMBS, 90), first);
  return savedMore(acted(s, { type: 'endFocus', at: first }, { type: 'dismiss', at: first }), 30);
}

describe('a bought point in play (spec 05, Engine)', () => {
  it('lets a site waiting on points be raised in the next played second', () => {
    const s = waiting();
    const at = WAITED;
    expect(allowance(s)).toEqual({ used: 3, total: 3 });
    // The first comb stood when placed: only the sites raised count as deployed.
    expect(s.hive.deployed.comb).toBe(2);
    const bought = buy(s, at);
    const played = advanceTo(acted(bought, { type: 'beginFocus', habit: 'h1', minutes: 25, at }), at + 1000);
    expect(played.hive.deployed.comb).toBe(3);
    expect(allowance(played)).toEqual({ used: 4, total: 4 });
    // Without the point, the same second deploys nothing.
    const plain = advanceTo(acted(s, { type: 'beginFocus', habit: 'h1', minutes: 25, at }), at + 1000);
    expect(plain.hive.deployed.comb).toBe(2);
  });
});

describe('the allowance point’s readout (spec 05, Engine)', () => {
  it('reads the points bought, the next one’s price and whether the honey covers it', () => {
    const s = savedRich();
    expect(strengthReadout(s).point).toEqual({ bought: 0, price: 60000, affordable: true });
    expect(strengthReadout(buy(s)).point).toEqual({ bought: 1, price: 180000, affordable: false });
  });

  it('keeps strength shown once a point is bought, though the honey left covers nothing', () => {
    // Sessions of 150 and 90 minutes make about 61 100 honey: a point leaves under 1 500, the cheapest level (stingers' first).
    const bought = buy(savedRich());
    expect(bought.honey.toNumber()).toBeLessThan(1500);
    expect(showsStrength(bought)).toBe(true);
  });
});
