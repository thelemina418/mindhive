import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { saved } from './saved.test-helper';
import { advance, advanceTo, apply, bees, permits, showsStrength, strengthReadout, strikes, type GameState } from './engine';

const MIN = 60_000;
const AT = 60 * MIN;

/** `state` with a stingers level bought at `at`, the end of the saved session. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyLevel', kind: 'stingers', at });

/** A 55-minute session saved: 10 120 honey, and the soldiers still striking three cells. */
const STRIKING = 55 * MIN;
const striking = (): GameState => saved(55);

describe('buying a stingers level (spec 05, Engine)', () => {
  it('pays 10 000 honey for the first level and raises stingers to 1', () => {
    const s = saved(60);
    const bought = buy(s);
    expect(bought.strength.levels.stingers).toBe(1);
    expect(s.honey.sub(bought.honey).toNumber()).toBe(10000);
  });

  it('prices each level at 10 000 × 3^level: 10 000, 30 000, then 90 000', () => {
    // Two and a half hours saved, 52 915 honey, covers 10 000 + 30 000 but not 90 000 more.
    const s = saved(150);
    const at = 150 * MIN;
    const twice = buy(buy(s, at), at);
    expect(twice.strength.levels.stingers).toBe(2);
    expect(s.honey.sub(twice.honey).toNumber()).toBe(40000);
    expect(permits(twice, { type: 'buyLevel', kind: 'stingers' })).toEqual({ refused: true });
    expect(apply(twice, { type: 'buyLevel', kind: 'stingers', at })).toBe(twice);
  });

  it('is refused while the honey doesn’t cover the price', () => {
    // Forty minutes make about 6 000 honey.
    const s = saved(40);
    expect(s.honey.toNumber()).toBeLessThan(10000);
    expect(permits(s, { type: 'buyLevel', kind: 'stingers' })).toEqual({ refused: true });
  });

  it('waits for the end of focus and of a breather', () => {
    const rich = saved(60);
    const inFocus = acted(rich, { type: 'beginFocus', habit: 'h1', minutes: 25, at: AT });
    expect(permits(inFocus, { type: 'buyLevel', kind: 'stingers' })).toEqual({ waits: 'focus' });
    expect(apply(inFocus, { type: 'buyLevel', kind: 'stingers', at: AT })).toBe(inFocus);
    // 60 minutes credited banks a breather.
    const breathing = acted(rich, { type: 'takeBreather', at: AT });
    expect(permits(breathing, { type: 'buyLevel', kind: 'stingers' })).toEqual({ waits: 'breather' });
  });

  it('leaves levels, honey and the brood as they were through an hour of tending', () => {
    const s = buy(saved(60));
    const later = advance(advanceTo(s, AT + 60 * MIN), 3600, 'tending');
    expect(later.strength).toEqual(s.strength);
    expect(later.honey.eq(s.honey)).toBe(true);
    expect(later.hive).toEqual(s.hive);
  });
});

/** The seconds into a 25-minute session begun at the end of `state`'s that the hive first takes ground. */
function firstTaken(state: GameState): number {
  let s = acted(state, { type: 'beginFocus', habit: 'h1', minutes: 25, at: STRIKING });
  const before = s.hive.cellsTaken;
  for (let t = 1; t <= 25 * 60; t++) {
    s = advanceTo(s, STRIKING + t * 1000);
    if (s.hive.cellsTaken > before) return t;
  }
  throw new Error('no ground taken');
}

describe('a stingers level in play (spec 05, Engine)', () => {
  it('strikes ×1.7: of two hives played the same, the one with a level takes its next cell sooner', () => {
    const rich = striking();
    const plain = firstTaken(rich);
    const stung = firstTaken(buy(rich, STRIKING));
    expect(stung).toBeLessThan(plain);
  });

  it('strikes the hive’s whole strike × 1.7 from the next played second', () => {
    const rich = striking();
    const total = (s: GameState) => Object.values(strikes(s)).reduce((n, x) => n + x, 0);
    // 162 soldiers strike 1/s each.
    expect(bees(rich).soldiers).toBe(162);
    expect(total(rich)).toBeCloseTo(162, 9);
    expect(total(buy(rich, STRIKING))).toBeCloseTo(275.4, 9);
  });
});

/** The stingers row of `state`'s strength readout. */
const stingers = (state: GameState) => strengthReadout(state).kinds.find((k) => k.kind === 'stingers')!;

describe('the strength readout (spec 05, Engine)', () => {
  it('reads the next stingers level: its price, its factor and the strike before and after', () => {
    const next = stingers(striking());
    expect(next).toEqual({ kind: 'stingers', name: 'Stingers', level: 0, effect: 'strike', factor: 1.7, unit: 's', before: 162, after: next.after, price: 10000, affordable: true });
    expect(next.after).toBeCloseTo(275.4, 9);
  });

  it('gives as its after the strike play then gives', () => {
    const rich = striking();
    const next = stingers(rich);
    const bought = buy(rich, STRIKING);
    const total = Object.values(strikes(bought)).reduce((n, x) => n + x, 0);
    expect(total).toBeCloseTo(next.after, 9);
    expect(stingers(bought)).toMatchObject({ level: 1, before: next.after, price: 30000, affordable: false });
  });
});

describe('when strength shows (spec 05, Engine)', () => {
  it('shows once the honey covers the cheapest level, and not before', () => {
    // Fifty minutes make about 8 690 honey, fifty-five about 10 120.
    expect(showsStrength(saved(50))).toBe(false);
    expect(showsStrength(saved(55))).toBe(true);
  });

  it('stays once anything is bought, though the honey left covers nothing', () => {
    const bought = buy(saved(55), 55 * MIN);
    expect(bought.honey.toNumber()).toBeLessThan(10000);
    expect(showsStrength(bought)).toBe(true);
  });
});
