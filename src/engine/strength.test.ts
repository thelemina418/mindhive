import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { saved } from './saved.test-helper';
import { advance, advanceTo, apply, bees, levelPrice, NO_STRENGTH, permits, shellById, showsStrength, strengthReadout, strikes, type GameState } from './engine';

const MIN = 60_000;
const AT = 80 * MIN;

/** `state` with a stingers level bought at `at`, the end of the saved session. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyLevel', kind: 'stingers', at });

/** A 79-minute session saved: 10 005 honey, and the soldiers still striking three cells. */
const STRIKING = 79 * MIN;
const striking = (): GameState => saved(79);

describe('buying a stingers level (spec 05, Engine)', () => {
  it('pays 1 500 honey for the first level and raises stingers to 1', () => {
    const s = saved(80);
    const bought = buy(s);
    expect(bought.strength.levels.stingers).toBe(1);
    expect(s.honey.sub(bought.honey).toNumber()).toBe(1500);
  });

  it('prices the first level 1 500 on every shell, then 50 000 × 3^(level − 1) × the shell’s prices: 50 000, then 150 000 on Lilith (#321)', () => {
    // 178 minutes saved, 40 934 honey, covers 1 500 but not 50 000 more.
    const s = saved(178);
    const at = 178 * MIN;
    const once = buy(s, at);
    expect(s.honey.sub(once.honey).toNumber()).toBe(1500);
    expect(permits(once, { type: 'buyLevel', kind: 'stingers' })).toEqual({ refused: true });
    expect(apply(once, { type: 'buyLevel', kind: 'stingers', at })).toBe(once);
    const lilith = shellById('lilith');
    const at2 = { ...NO_STRENGTH, levels: { ...NO_STRENGTH.levels, stingers: 2 } };
    expect([levelPrice(lilith, NO_STRENGTH, 'stingers'), levelPrice(lilith, once.strength, 'stingers'), levelPrice(lilith, at2, 'stingers')]).toEqual([1500, 50000, 150000]);
    const thaumiel = shellById('thaumiel');
    expect(levelPrice(thaumiel, NO_STRENGTH, 'stingers')).toBe(1500);
    expect(levelPrice(thaumiel, once.strength, 'stingers')).toBe(Math.round(50000 * thaumiel.prices));
  });

  it('is refused while the honey doesn’t cover the price', () => {
    // 25 minutes make about 1 420 honey.
    const s = saved(25);
    expect(s.honey.toNumber()).toBeLessThan(1500);
    expect(permits(s, { type: 'buyLevel', kind: 'stingers' })).toEqual({ refused: true });
  });

  it('waits for the end of focus and of a breather', () => {
    const rich = saved(80);
    const inFocus = acted(rich, { type: 'beginFocus', habit: 'h1', minutes: 25, at: AT });
    expect(permits(inFocus, { type: 'buyLevel', kind: 'stingers' })).toEqual({ waits: 'focus' });
    expect(apply(inFocus, { type: 'buyLevel', kind: 'stingers', at: AT })).toBe(inFocus);
    // 80 minutes credited banks a breather.
    const breathing = acted(rich, { type: 'takeBreather', at: AT });
    expect(permits(breathing, { type: 'buyLevel', kind: 'stingers' })).toEqual({ waits: 'breather' });
  });

  it('leaves levels, honey and the brood as they were through an hour of tending', () => {
    const s = buy(saved(80));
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
    // 168 soldiers strike 1/s each.
    expect(bees(rich).soldiers).toBe(168);
    expect(total(rich)).toBeCloseTo(168, 9);
    expect(total(buy(rich, STRIKING))).toBeCloseTo(285.6, 9);
  });
});

/** The stingers row of `state`'s strength readout. */
const stingers = (state: GameState) => strengthReadout(state).kinds.find((k) => k.kind === 'stingers')!;

describe('the strength readout (spec 05, Engine)', () => {
  it('reads the next stingers level: its price, its factor and the strike before and after', () => {
    const next = stingers(striking());
    expect(next).toEqual({ kind: 'stingers', name: 'Stingers', level: 0, effect: 'strike', factor: 1.7, unit: 's', before: 168, after: next.after, price: 1500, affordable: true });
    expect(next.after).toBeCloseTo(285.6, 9);
  });

  it('gives as its after the strike play then gives', () => {
    const rich = striking();
    const next = stingers(rich);
    const bought = buy(rich, STRIKING);
    const total = Object.values(strikes(bought)).reduce((n, x) => n + x, 0);
    expect(total).toBeCloseTo(next.after, 9);
    expect(stingers(bought)).toMatchObject({ level: 1, before: next.after, price: 50000, affordable: false });
  });
});

describe('when strength shows (spec 05, Engine)', () => {
  it('shows once the honey covers the cheapest level, and not before', () => {
    // 25 minutes make about 1 420 honey, 26 about 1 510: the first stingers level is 1 500 (#321).
    expect(showsStrength(saved(25))).toBe(false);
    expect(showsStrength(saved(26))).toBe(true);
  });

  it('stays once anything is bought, though the honey left covers nothing', () => {
    const bought = buy(saved(26), 26 * MIN);
    expect(bought.honey.toNumber()).toBeLessThan(1500);
    expect(showsStrength(bought)).toBe(true);
  });
});
