import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { saved } from './plan-edits.test-helper';
import { advanceTo, bees, strengthReadout, type GameState } from './engine';

const MIN = 60_000;
/** A 90-minute session saved: 36 919 honey, enough for brood's first level. */
const RICH = 90;
const AT = RICH * MIN;

/** `state` with a brood level bought at `at`, the end of the saved session. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyLevel', kind: 'brood', at });

/** `state` played through a 25-minute focus session begun at `at`. */
const session = (state: GameState, at = AT): GameState => advanceTo(acted(state, { type: 'beginFocus', habit: 'h1', minutes: 25, at }), at + 25 * MIN);

describe('buying a brood level (spec 05, Engine)', () => {
  it('pays 30 000 honey for the first level and raises brood to 1', () => {
    const s = saved(RICH);
    const bought = buy(s);
    expect(bought.strength.levels.brood).toBe(1);
    expect(s.honey.sub(bought.honey).toNumber()).toBe(30000);
  });
});

describe('a brood level in play (spec 05, Engine)', () => {
  it('hatches more bees: of two hives played the same, the one with a level has more by the session’s end', () => {
    const s = saved(RICH);
    const plain = bees(session(s));
    const brooded = bees(session(buy(s)));
    expect(brooded.total).toBeGreaterThan(plain.total);
  });

  it('hatches its extra bees in the caste mix’s share', () => {
    const s = saved(RICH);
    const plain = bees(session(s));
    const brooded = bees(session(buy(s)));
    const extra = brooded.total - plain.total;
    // The default caste mix is 35% soldiers; whole bees round each caste by at most one.
    expect(Math.abs(brooded.soldiers - plain.soldiers - 0.35 * extra)).toBeLessThanOrEqual(1);
  });
});

describe('the brood readout (spec 05, Engine)', () => {
  it('reads the next brood level: its price, its factor and the hatching before and after', () => {
    const brood = strengthReadout(saved(RICH)).kinds.find((k) => k.kind === 'brood')!;
    expect(brood).toMatchObject({ name: 'Brood', level: 0, effect: 'hatching', factor: 1.5, unit: 'min', price: 30000, affordable: true });
    expect(brood.after).toBeCloseTo(brood.before * 1.5, 12);
  });

  it('gives as its after the hatching play then gives', () => {
    const s = saved(RICH);
    const next = strengthReadout(s).kinds.find((k) => k.kind === 'brood')!;
    const begun = acted(buy(s), { type: 'beginFocus', habit: 'h1', minutes: 25, at: AT });
    const second = advanceTo(begun, AT + 1000);
    // The readout counts bees a minute.
    expect((second.hive.brood - begun.hive.brood) * 60).toBeCloseTo(next.after, 9);
  });
});
