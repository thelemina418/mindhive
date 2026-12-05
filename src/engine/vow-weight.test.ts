/** The Weight vow (spec 17, #198): every resistance multiplied; fulfilled, a permanent conquest multiplier apart from the Queen row's. */
import { describe, expect, it } from 'vitest';
import { foundedHive, hiveRates, keyOf, neighbours, TUNING, type GameState, type Hive } from './engine';
import { acted, all, cleared, edited, inBivouac, laid, scenario, targeting, unsealed, vowed, vowsSetAside, withQueen, type Step } from './scenario.test-helper';

const { resistance, conquest } = TUNING.vows.Weight;

/** Each qliphah's resistance in `hive`, by cell. */
const resistances = (hive: Hive): Record<string, number> =>
  Object.fromEntries(Object.entries(hive.cells).flatMap(([k, c]) => (c.kind === 'sealed' ? [[k, c.resistance.toNumber()]] : [])));

/** A hive founded after ☿ and ♀, bound by `vows`. */
const founded = (...steps: Step[]): GameState => scenario(unsealed('Mercury', 'Venus'), inBivouac(), ...steps, acted({ type: 'found', at: 0 }));

describe('the hardship: every resistance multiplied', () => {
  it('multiplies every qliphah’s resistance in the hive founded, and in the bivouac’s preview', () => {
    const plain = resistances(founded().hive);
    const bound = resistances(founded(vowed('Weight')).hive);
    expect(Object.keys(bound)).toEqual(Object.keys(plain));
    expect(Object.keys(plain).length).toBeGreaterThan(0);
    for (const k of Object.keys(plain)) expect(bound[k]).toBeCloseTo(plain[k]! * resistance);
    const preview = scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Weight'));
    expect(resistances(foundedHive(preview))).toEqual(bound);
  });

  it('acts nowhere when not taken, and is set aside with the vow', () => {
    const plain = resistances(founded().hive);
    expect(resistances(founded(vowed('Weight'), vowsSetAside('Weight')).hive)).toEqual(plain);
  });
});

/** A hive founded after one bound by Weight was cleared, the vow set aside: its reward acts. */
const rewarded = (): GameState =>
  scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Weight'), acted({ type: 'found', at: 0 }), cleared, all(inBivouac(), vowsSetAside('Weight'), acted({ type: 'found', at: 0 })));

/** The very same hive with the reward taken away: a state play cannot reach, to compare against. */
const unrewarded: Step = edited((s) => ({ ...s, vows: { ...s.vows, rewards: [] } }));

/** The Queen row's conquest bought to level 2. */
const conquestTwo = withQueen({ conquest: 2 });

describe('the reward: a permanent conquest multiplier', () => {
  /** The qi/s diverted into an unlocked qliphah beside a Sol laid at 1,0, targeted. */
  const diverted = (s: GameState): number => {
    const target = neighbours({ q: 1, r: 0 }).find((c) => {
      const at = s.hive.cells[keyOf(c)];
      return at?.kind === 'sealed' && at.lock === null;
    })!;
    return hiveRates(all(laid({ '1,0': 'Sol' }), targeting(target))(s)).diversion[keyOf(target)]!.toNumber();
  };

  it('fulfilled, Weight multiplies the qi diverted into every target, and stacks with the Queen row’s', () => {
    const s = rewarded();
    expect(s.vows.rewards).toEqual(['Weight']);
    const without = unrewarded(s);
    const base = diverted(without);
    expect(base).toBeGreaterThan(0);
    expect(diverted(s)).toBeCloseTo(base * conquest);
    expect(diverted(conquestTwo(s))).toBeCloseTo(diverted(conquestTwo(without)) * conquest);
  });

  it('touches neither honey nor Tide', () => {
    const s = rewarded();
    const without = unrewarded(s);
    expect(hiveRates(s).honey.toNumber()).toBe(hiveRates(without).honey.toNumber());
    expect(hiveRates(s).tide.toNumber()).toBe(hiveRates(without).tide.toNumber());
  });
});
