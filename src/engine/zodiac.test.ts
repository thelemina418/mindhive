import { describe, expect, it } from 'vitest';
import { affordableCounts, apply, elementBonus, hiveRates, initialState, keyOf, maxBuy, NONE_AWAY, readyToTend, reveal, signCost, signOpen, SIGNS, type Action, type GameState, type Hex, type Sign } from './engine';
import { D, toNumber } from './num';
import { conquerSanctum } from './sanctum.test-helper';
import { startFocus } from './focus.test-helper';

const cost = (state: GameState, sign: Sign) => {
  const c = signCost(state, sign);
  return c === null ? null : toNumber(c);
};

describe('the sign catalogue', () => {
  it('lists the twelve signs in zodiac order, each with its symbol, ruler and triplicity', () => {
    expect(SIGNS.map((s) => `${s.symbol} ${s.name} ${s.ruler} ${s.element}`)).toEqual([
      '♈ Aries Mars Fire',
      '♉ Taurus Venus Earth',
      '♊ Gemini Mercury Air',
      '♋ Cancer Moon Water',
      '♌ Leo Sun Fire',
      '♍ Virgo Mercury Earth',
      '♎ Libra Venus Air',
      '♏ Scorpio Mars Water',
      '♐ Sagittarius Jupiter Fire',
      '♑ Capricorn Saturn Earth',
      '♒ Aquarius Saturn Air',
      '♓ Pisces Jupiter Water',
    ]);
  });
});

describe('signOpen', () => {
  it('opens only ♋ and ♌ in a fresh game, their rulers ☽ and ☉ being open from the start', () => {
    expect(SIGNS.filter((s) => signOpen(initialState(), s.name)).map((s) => s.name)).toEqual(['Cancer', 'Leo']);
  });

  it('opens ♊ and ♍ when ☿ is unsealed by conquering its sanctum', () => {
    const s = conquerSanctum('Mercury');
    expect(SIGNS.filter((x) => signOpen(s, x.name)).map((x) => x.name)).toEqual(['Gemini', 'Cancer', 'Leo', 'Virgo']);
  });

  it('opens ♉ and ♎ when ♀ is unsealed by conquering its sanctum', () => {
    const s = conquerSanctum('Venus');
    expect(SIGNS.filter((x) => signOpen(s, x.name)).map((x) => x.name)).toEqual(['Taurus', 'Cancer', 'Leo', 'Libra']);
  });
});

describe('signCost', () => {
  it('starts at each base cost: ♌ 50, ♋ 80, ♊ 2 000, ♍ 3 500, ♉ 6 000, ♎ 9 000', () => {
    const s = initialState();
    expect((['Leo', 'Cancer', 'Gemini', 'Virgo', 'Taurus', 'Libra'] as const).map((x) => cost(s, x))).toEqual([50, 80, 2000, 3500, 6000, 9000]);
  });

  it('grows ×1.6 a level: Leo at levels 1, 2 and 3 costs 80, 128 and 204.8', () => {
    const at = (level: number): GameState => ({ ...initialState(), zodiac: { Leo: level } });
    expect(cost(at(1), 'Leo')).toBeCloseTo(80);
    expect(cost(at(2), 'Leo')).toBeCloseTo(128);
    expect(cost(at(3), 'Leo')).toBeCloseTo(204.8);
  });

  it('prices every sign, ♑ and ♒ for when ♄ is unsealed (spec 07)', () => {
    for (const { name } of SIGNS) expect(signCost(initialState(), name), name).not.toBeNull();
    expect(cost(initialState(), 'Capricorn')).toBeGreaterThan(cost(initialState(), 'Pisces')!);
  });
});

describe('buySign', () => {
  /** `state` holding `n` honey, with whatever that reveals already revealed, so a no-op is the very same state. */
  const withHoney = (n: number, state: GameState = initialState()): GameState => reveal({ ...state, honey: D(n) });
  const buy = (state: GameState, sign: Sign) => apply(state, { type: 'buySign', sign, max: false, at: 0 });

  it('buys one level of Leo for 50, leaving the rest of the honey', () => {
    const bought = buy(withHoney(130), 'Leo');
    expect(bought.zodiac).toEqual({ Leo: 1 });
    expect(toNumber(bought.honey)).toBe(80);
  });

  it('then charges the next level’s cost, 80, and sets level 2', () => {
    const twice = buy(buy(withHoney(130), 'Leo'), 'Leo');
    expect(twice.zodiac).toEqual({ Leo: 2 });
    expect(toNumber(twice.honey)).toBe(0);
  });

  it('buys at exactly the cost', () => {
    expect(buy(withHoney(80), 'Cancer').zodiac).toEqual({ Cancer: 1 });
  });

  it('keeps the levels of the other signs', () => {
    const s: GameState = { ...withHoney(100), zodiac: { Cancer: 2 } };
    expect(buy(s, 'Leo').zodiac).toEqual({ Cancer: 2, Leo: 1 });
  });

  describe('is a no-op, returning the same state,', () => {
    const cases: Record<string, [GameState, Sign]> = {
      'outside tending': [startFocus(withHoney(1000), 0), 'Leo'],
      'with an honesty report owed': [withHoney(1000, { ...initialState(), honesty: { ...NONE_AWAY, awaySeconds: 60 } }), 'Leo'],
      'on a sealed sign': [withHoney(1e9), 'Gemini'],
      'when unaffordable': [withHoney(49), 'Leo'],
    };
    for (const [name, [state, sign]] of Object.entries(cases)) {
      it(name, () => {
        expect(buy(state, sign)).toBe(state);
      });
    }
  });
});

describe('elementBonus', () => {
  it('is ×1 with no sign levels, for every element', () => {
    expect((['Fire', 'Water', 'Air', 'Earth'] as const).map((e) => elementBonus({}, e))).toEqual([1, 1, 1, 1]);
  });

  it('adds the levels within a triplicity: Leo 3 and Aries 2 make Fire ×1.5, and leave the others ×1', () => {
    const zodiac = { Leo: 3, Aries: 2 };
    expect(elementBonus(zodiac, 'Fire')).toBeCloseTo(1.5);
    expect([elementBonus(zodiac, 'Water'), elementBonus(zodiac, 'Air'), elementBonus(zodiac, 'Earth')]).toEqual([1, 1, 1]);
  });

  it('gives each triplicity its own three signs: Cancer 1, Scorpio 1, Pisces 1 make Water ×1.3', () => {
    expect(elementBonus({ Cancer: 1, Scorpio: 1, Pisces: 1, Gemini: 4 }, 'Water')).toBeCloseTo(1.3);
    expect(elementBonus({ Gemini: 1, Libra: 1, Aquarius: 2 }, 'Air')).toBeCloseTo(1.4);
    expect(elementBonus({ Taurus: 1, Virgo: 2, Capricorn: 3 }, 'Earth')).toBeCloseTo(1.6);
  });
});

describe('the triplicity bonus at the Heart', () => {
  const A: Hex = { q: 1, r: 0 };
  const B: Hex = { q: 2, r: 0 };
  const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
  const levels = (s: GameState, zodiac: GameState['zodiac']): GameState => ({ ...s, zodiac });
  /** Sol on A beside the Heart: 1.6 raw qi/s arrives. */
  const raw = () => apply(initialState(), place('Sol', A));
  /** Sol on B behind Luna on A: 1.008 Water qi/s arrives. */
  const water = () => [place('Sol', B), place('Luna', A)].reduce(apply, initialState());

  it('counts raw qi as Fire: Aries 1 (its ruler ♂ absent) makes 1.6 raw qi/s into 1.76 honey/s', () => {
    expect(toNumber(hiveRates(levels(raw(), { Aries: 1 })).honey)).toBeCloseTo(1.76);
  });

  it('makes raw qi ×1.1 honey with Leo at level 1, on top of Sol\'s ×1.25: 1.6 ×1.25 ×1.1 = 2.2', () => {
    expect(toNumber(hiveRates(levels(raw(), { Leo: 1 })).honey)).toBeCloseTo(1.6 * 1.25 * 1.1);
  });

  it('gives Water-tinted qi the Water bonus and not the Fire one: Cancer 1 makes 1.008 into 1.386', () => {
    // Luna's ×1.25 raises 1.008 to 1.26, and the Water bonus makes it 1.26 ×1.1 = 1.386.
    expect(toNumber(hiveRates(levels(water(), { Cancer: 1 })).honey)).toBeCloseTo(1.386);
    expect(toNumber(hiveRates(levels(water(), { Aries: 3 })).honey)).toBeCloseTo(1.008);
    expect(toNumber(hiveRates(levels(raw(), { Pisces: 3 })).honey)).toBeCloseTo(1.6);
  });

  it('reads the levels of the state it is given, for the same hive', () => {
    const s = raw();
    expect(toNumber(hiveRates(s).honey)).toBeCloseTo(1.6);
    expect(toNumber(hiveRates(levels(s, { Aries: 2 })).honey)).toBeCloseTo(1.92);
    expect(toNumber(hiveRates(s).honey)).toBeCloseTo(1.6);
  });

  it('leaves diversion alone, and forgone is still the honey drop', () => {
    // Luna passes 1.26, drained 20% → 1.008, diverts 25% → 0.252, leaving 0.756 Water qi/s.
    const targeted = apply(water(), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    const rates = hiveRates(levels(targeted, { Pisces: 2 }));
    expect(toNumber(rates.diversion[keyOf({ q: 1, r: -1 })]!)).toBeCloseTo(0.252);
    expect(toNumber(rates.honey)).toBeCloseTo(0.756 * 1.2);
    expect(toNumber(rates.forgone)).toBeCloseTo(1.008 * 1.2 - 0.756 * 1.2);
  });
});

/**
 * The total of Leo's next `k` levels from `from`, each as signCost charges it
 * (×1.6 a level is not exact in floating point: level 2 is 128.00000000000003).
 */
const leoTotal = (from: number, k: number): number =>
  Array.from({ length: k }, (_, i) => toNumber(signCost({ zodiac: { Leo: from + i } }, 'Leo')!)).reduce((a, b) => a + b, 0);

describe('maxBuy', () => {
  const withHoney = (n: number, state: GameState = initialState()): GameState => reveal({ ...state, honey: D(n) });

  // Leo from level 0: 50, 80, 128, 204.8, so two levels total 130 and three 258.
  it('buys k levels with honey exactly their total, and k − 1 with one less', () => {
    expect(maxBuy(withHoney(130), 'Leo')).toMatchObject({ count: 2 });
    expect(toNumber(maxBuy(withHoney(130), 'Leo').cost)).toBe(130);
    expect(maxBuy(withHoney(129), 'Leo')).toMatchObject({ count: 1 });
    expect(toNumber(maxBuy(withHoney(129), 'Leo').cost)).toBe(50);
  });

  it('counts from the sign’s current level', () => {
    // Leo 3: 204.8, then 327.68, together 532.48.
    const s = withHoney(leoTotal(3, 2) + 1e-9, { ...initialState(), zodiac: { Leo: 3 } });
    expect(maxBuy(s, 'Leo').count).toBe(2);
  });

  it('is zero when the next level is unaffordable or the sign sealed', () => {
    expect(maxBuy(withHoney(49), 'Leo').count).toBe(0);
    expect(maxBuy(withHoney(1e9), 'Gemini').count).toBe(0);
  });

  it('reaches the boundary at large honey, leaving less than the next cost', () => {
    const s = withHoney(1e60);
    const { count, cost } = maxBuy(s, 'Leo');
    expect(count).toBeGreaterThan(100);
    const after = { ...s, honey: s.honey.sub(cost), zodiac: { Leo: count } };
    expect(after.honey.gte(0)).toBe(true);
    expect(after.honey.lt(signCost(after, 'Leo')!)).toBe(true);
  });
});

describe('buySign with max', () => {
  const withHoney = (n: number, state: GameState = initialState()): GameState => reveal({ ...state, honey: D(n) });
  const buyMax = (state: GameState, sign: Sign) => apply(state, { type: 'buySign', sign, max: true, at: 0 });

  it('buys as many levels as honey covers, spending the sum of their costs and leaving less than the next', () => {
    // Four levels total 462.8, the fifth costs 327.68.
    const bought = buyMax(withHoney(600), 'Leo');
    expect(bought.zodiac).toEqual({ Leo: 4 });
    expect(toNumber(bought.honey)).toBeCloseTo(137.2, 9);
    expect(bought.honey.lt(signCost(bought, 'Leo')!)).toBe(true);
  });

  it('buys the last level at exactly its cost', () => {
    const bought = buyMax(withHoney(130), 'Leo');
    expect(bought.zodiac).toEqual({ Leo: 2 });
    expect(toNumber(bought.honey)).toBe(0);
  });

  it('spends the same as that many single buys', () => {
    const one = (s: GameState) => apply(s, { type: 'buySign', sign: 'Cancer', max: false, at: 0 });
    const start = withHoney(5000, { ...initialState(), zodiac: { Cancer: 2 } });
    const max = buyMax(start, 'Cancer');
    let single = start;
    for (let i = 0; i < (max.zodiac.Cancer ?? 0) - 2; i++) single = one(single);
    expect(max.zodiac).toEqual(single.zodiac);
    expect(max.honey.eq(single.honey)).toBe(true);
  });

  describe('is a no-op, returning the same state,', () => {
    const cases: Record<string, [GameState, Sign]> = {
      'outside tending': [startFocus(withHoney(1000), 0), 'Leo'],
      'with an honesty report owed': [withHoney(1000, { ...initialState(), honesty: { ...NONE_AWAY, awaySeconds: 60 } }), 'Leo'],
      'on a sealed sign': [withHoney(1e9), 'Gemini'],
      'when unaffordable': [withHoney(49), 'Leo'],
    };
    for (const [name, [state, sign]] of Object.entries(cases)) {
      it(name, () => {
        expect(buyMax(state, sign)).toBe(state);
      });
    }
  });
});

describe('readyToTend with signs', () => {
  const withHoney = (n: number, state: GameState = initialState()): GameState => ({ ...state, honey: D(n) });

  it('adds each affordable open sign once, however many levels honey covers', () => {
    expect(readyToTend(withHoney(49))).toBe(2);
    expect(readyToTend(withHoney(50))).toBe(3);
    expect(readyToTend(withHoney(1e6))).toBe(4);
  });

  it('counts a sign only once it is open', () => {
    const mercury = { ...initialState(), unsealed: ['Mercury' as const] };
    expect(readyToTend(withHoney(1e6, mercury)) - readyToTend(withHoney(0, mercury))).toBe(4);
  });
});

describe('affordableCounts', () => {
  const withHoney = (n: number, state: GameState = initialState()): GameState => ({ ...state, honey: D(n) });

  // Leo 50, 80, 128 …; Cancer 80, 128 …: each row on the whole of the honey, one level at a time at rising cost.
  it('gives each open sign the levels the honey buys now, counted on its own', () => {
    expect(affordableCounts(withHoney(130))).toEqual({ Leo: 2, Cancer: 1 });
    expect(affordableCounts(withHoney(258))).toEqual({ Leo: 3, Cancer: 2 });
  });

  it('leaves out a sign it can’t afford a level of, and every sealed sign', () => {
    expect(affordableCounts(withHoney(49))).toEqual({});
    expect(affordableCounts(withHoney(79))).toEqual({ Leo: 1 });
    expect(Object.keys(affordableCounts(withHoney(1e9)))).toEqual(['Cancer', 'Leo']);
  });

  it('counts from each sign’s current level', () => {
    expect(affordableCounts(withHoney(130, { ...initialState(), zodiac: { Leo: 1 } }))).toEqual({ Leo: 1, Cancer: 1 });
  });
});
