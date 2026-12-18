import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { saved } from './saved.test-helper';
import { crafted } from './ground.test-helper';
import { advance, advanceTo, apply, bees, levelPrice, NO_STRENGTH, permits, shellById, showsStrength, strengthReadout, strikes, type GameState } from './engine';

const MIN = 60_000;
const AT = 80 * MIN;

/** `state` with a stingers level bought at `at`, the end of the saved session. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyLevel', kind: 'stingers', at });

/** A 79-minute session saved: about 10 500 honey, and the soldiers striking three cells. */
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
    // 20 minutes make about 1 480 honey.
    const s = saved(20);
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

/** A new game on Lilith with 400 bees, none kept, the cap off: 40% is 160 soldiers, enough to take her first cells. */
const army = (): GameState => acted(advanceTo(crafted({}, 400), 0), { type: 'setCapped', capped: false, at: 0 });

/** The seconds of focus played from `state` before the hive first takes ground. */
function firstTaken(state: GameState): number {
  let s = state;
  for (let t = 1; t <= 600; t++) {
    s = advance(s, 1, 'focus');
    if (s.hive.cellsTaken > state.hive.cellsTaken) return t;
  }
  throw new Error('no ground taken');
}

describe('a stingers level in play (spec 05, Engine)', () => {
  it('strikes ×1.7: of two hives played the same, the one with a level takes its next cell sooner', () => {
    // A stingers level is set by hand: the crafted hive has no honey saved to buy one.
    const plain = firstTaken(army());
    const stung = firstTaken({ ...army(), strength: { ...NO_STRENGTH, levels: { ...NO_STRENGTH.levels, stingers: 1 } } });
    expect(stung).toBeLessThan(plain);
  });

  it('strikes the hive’s whole strike × 1.7 from the next played second', () => {
    const rich = striking();
    const total = (s: GameState) => Object.values(strikes(s)).reduce((n, x) => n + x, 0);
    // 79 minutes hatch 4 740 ÷ 300 = 15.8, 15 whole bees: 27, 4 of them builders. 40% of the pool of 23 is 9.2: 9 soldiers, striking 1/s each.
    expect(bees(rich).soldiers).toBe(9);
    expect(total(rich)).toBeCloseTo(9, 9);
    // 9 × 1.7.
    expect(total(buy(rich, STRIKING))).toBeCloseTo(15.3, 9);
  });
});

/** The stingers row of `state`'s strength readout. */
const stingers = (state: GameState) => strengthReadout(state).kinds.find((k) => k.kind === 'stingers')!;

describe('the strength readout (spec 05, Engine)', () => {
  it('reads the next stingers level: its price, its factor and the strike before and after', () => {
    const next = stingers(striking());
    // 9 soldiers (above): 9/s, × 1.7 = 15.3/s.
    expect(next).toEqual({ kind: 'stingers', name: 'Stingers', level: 0, effect: 'strike', factor: 1.7, unit: 's', before: 9, after: next.after, price: 1500, affordable: true });
    expect(next.after).toBeCloseTo(15.3, 9);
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

describe('a brood level in tending (spec 05, Engine)', () => {
  it('leaves levels, honey, the brood and the ground as they were through an hour of tending', () => {
    // 150 minutes saved, about 30 100 honey, cover brood's first level (15 000).
    const s = acted(saved(150), { type: 'buyLevel', kind: 'brood', at: 150 * MIN });
    const later = advance(advanceTo(s, 210 * MIN), 3600, 'tending');
    expect(later.strength.levels).toEqual({ brood: 1, stingers: 0 });
    expect(later.honey.eq(s.honey)).toBe(true);
    expect(later.hive).toEqual(s.hive);
    expect(later.map).toEqual(s.map);
  });
});

describe('when strength shows (spec 05, Engine)', () => {
  it('shows once the honey covers the cheapest level, and not before', () => {
    // 20 minutes make about 1 480 honey, 21 about 1 560: the first stingers level is 1 500 (#321).
    expect(showsStrength(saved(20))).toBe(false);
    expect(showsStrength(saved(21))).toBe(true);
  });

  it('stays once anything is bought, though the honey left covers nothing', () => {
    const bought = buy(saved(26), 26 * MIN);
    expect(bought.honey.toNumber()).toBeLessThan(1500);
    expect(showsStrength(bought)).toBe(true);
  });
});
