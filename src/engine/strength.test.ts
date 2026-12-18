import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { saved } from './saved.test-helper';
import { crafted } from './ground.test-helper';
import { D } from './num';
import { advance, advanceTo, apply, bees, levelPrice, NO_STRENGTH, permits, shellById, showsStrength, strengthReadout, strikes, type GameState } from './engine';

const MIN = 60_000;
const AT = 80 * MIN;

/** `state` with a stingers level bought at `at`, the end of the saved session. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyLevel', kind: 'stingers', at });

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

/** A new game on Propylaia with 400 bees, none kept: 38 soldiers, every edge of her front full and 10 harrying. */
const army = (): GameState => advanceTo(crafted({}, 400, 'propylaia'), 0);

/** A game on Propylaia with 25 bees, none kept, and 10,500 honey, in tending at 80 minutes: 10 soldiers, 8 striking 1,1 across its two edges at warmth 0.7 (5.6 a second), 2 waiting, since 1.4 beats no cell's 2.5. */
const strikingOn = (): GameState => advanceTo({ ...crafted({}, 25, 'propylaia'), honey: D(10_500) }, AT);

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

  it('strikes × 1.7 from the next played second', () => {
    const rich = strikingOn();
    const total = (s: GameState) => Object.values(strikes(s)).reduce((n, x) => n + x, 0);
    expect(bees(rich).soldiers).toBe(10);
    expect(total(rich)).toBeCloseTo(5.6, 9);
    // 5.6 × 1.7; the 2 waiting would strike 2.38, still under 2.5.
    expect(total(buy(rich))).toBeCloseTo(9.52, 9);
  });
});

/** The stingers row of `state`'s strength readout. */
const stingers = (state: GameState) => strengthReadout(state).kinds.find((k) => k.kind === 'stingers')!;

describe('the strength readout (spec 05, Engine)', () => {
  it('reads the next stingers level: its price, its factor and the strike before and after', () => {
    const next = stingers(strikingOn());
    // The strike on the front (above): 5.6/s, × 1.7 = 9.52/s.
    expect(next).toEqual({ kind: 'stingers', name: 'Stingers', level: 0, effect: 'strike', factor: 1.7, unit: 's', before: next.before, after: next.after, price: 1500, affordable: true });
    expect(next.before).toBeCloseTo(5.6, 9);
    expect(next.after).toBeCloseTo(9.52, 9);
  });

  it('gives as its after the strike play then gives', () => {
    const rich = strikingOn();
    const next = stingers(rich);
    const bought = buy(rich);
    const total = Object.values(strikes(bought)).reduce((n, x) => n + x, 0);
    expect(total).toBeCloseTo(next.after, 9);
    // On Propylaia the second level is 50,000 ÷ 1.75.
    expect(stingers(bought)).toMatchObject({ level: 1, before: next.after, price: 28571, affordable: false });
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
