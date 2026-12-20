import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { saved } from './saved.test-helper';
import { advance, advanceTo, propolis, apply, buildingsReadout, permits, strengthReadout, type GameState } from './engine';

const MIN = 60_000;
/** A 60-minute session saved: about 4 480 honey (her husks' scaffolds spent from it, #344), enough for the first two points on Lilith (1 225 and 2 695) and not the third. */
const savedRich = (): GameState => saved(60);
const AT = 50 * MIN;

/** `state` with an measure of propolis bought at `at`. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyPropolis', at });

describe('buying an measure of propolis (spec 04, The tended hive, The propolis, placement and sites)', () => {
  it('pays 1 225 honey on Lilith for the first point and raises the propolis from 1 to 2', () => {
    const s = savedRich();
    const bought = buy(s);
    expect(bought.strength.propolis).toBe(1);
    expect(s.honey.sub(bought.honey).toNumber()).toBe(1225);
    expect(propolis(bought)).toEqual({ used: 0, total: 2 });
    expect(buildingsReadout(bought).propolis).toBe('0 of 2');
  });
});

describe('the measure of propolis’s price and waits (spec 04, The tended hive)', () => {
  it('prices each point at 1 225 × 2.2^bought: the third costs 5 929, more than is left after two', () => {
    const twice = buy(buy(savedRich()));
    expect(strengthReadout(twice).propolis.price).toBe(5929);
    expect(permits(twice, { type: 'buyPropolis' })).toEqual({ refused: true });
    expect(apply(twice, { type: 'buyPropolis', at: AT })).toBe(twice);
  });

  it('is refused while the honey doesn’t cover the price', () => {
    // A 10-minute session makes less than 1 225.
    const s = saved(10);
    expect(s.honey.toNumber()).toBeLessThan(1225);
    expect(permits(s, { type: 'buyPropolis' })).toEqual({ refused: true });
  });

  it('waits for the end of focus and of a breather', () => {
    const rich = savedRich();
    const inFocus = acted(rich, { type: 'beginFocus', habit: 'h1', minutes: 25, at: AT });
    expect(permits(inFocus, { type: 'buyPropolis' })).toEqual({ waits: 'focus' });
    expect(apply(inFocus, { type: 'buyPropolis', at: AT })).toBe(inFocus);
    const breathing = acted(rich, { type: 'takeBreather', at: AT });
    expect(permits(breathing, { type: 'buyPropolis' })).toEqual({ waits: 'breather' });
  });

  it('leaves the propolis and honey as they were through an hour of tending', () => {
    const s = buy(savedRich());
    const later = advance(advanceTo(s, AT + 60 * MIN), 3600, 'tending');
    expect(propolis(later)).toEqual(propolis(s));
    expect(later.strength).toEqual(s.strength);
    expect(later.honey.eq(s.honey)).toBe(true);
  });
});

describe('the measure of propolis’s readout (spec 04, The tended hive)', () => {
  it('reads the points bought, the next one’s price and whether the honey covers it', () => {
    const s = savedRich();
    expect(strengthReadout(s).propolis).toEqual({ bought: 0, price: 1225, affordable: true });
    expect(strengthReadout(buy(buy(s))).propolis).toEqual({ bought: 2, price: 5929, affordable: false });
  });

  it('is not strength: a point bought raises no strength kind', () => {
    const s = saved(25);
    const bought = buy(s);
    expect(bought.strength.levels).toEqual(s.strength.levels);
    expect(bought.strength.propolis).toBe(s.strength.propolis + 1);
  });
});
