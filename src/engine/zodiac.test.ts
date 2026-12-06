import { describe, expect, it } from 'vitest';
import { affordableCounts, apply, initialState, maxBuy, NONE_AWAY, reveal, signCost, signOpen, SIGNS, TRIPLICITY, type GameState, type Sign } from './engine';
import { D, toNumber } from './num';
import { conquerSanctum } from './sanctum.test-helper';
import { startFocus } from './focus.test-helper';
import { inAlbedo } from './scenario.test-helper';

/** A fresh game standing in Albedo, where the signs open (spec 19, #207). */
const albedo = (): GameState => inAlbedo(initialState());

const cost = (state: GameState, sign: Sign) => {
  const c = signCost(state, sign);
  return c === null ? null : toNumber(c);
};

describe('the sign catalogue', () => {
  it('lists the twelve signs in zodiac order, each with its symbol, ruler, triplicity and modality', () => {
    expect(SIGNS.map((s) => `${s.symbol} ${s.name} ${s.ruler} ${s.element} ${s.modality}`)).toEqual([
      '♈ Aries Mars Fire cardinal',
      '♉ Taurus Venus Earth fixed',
      '♊ Gemini Mercury Air mutable',
      '♋ Cancer Moon Water cardinal',
      '♌ Leo Sun Fire fixed',
      '♍ Virgo Mercury Earth mutable',
      '♎ Libra Venus Air cardinal',
      '♏ Scorpio Mars Water fixed',
      '♐ Sagittarius Jupiter Fire mutable',
      '♑ Capricorn Saturn Earth cardinal',
      '♒ Aquarius Saturn Air fixed',
      '♓ Pisces Jupiter Water mutable',
    ]);
  });

  it('groups each element’s three signs, cardinal, fixed then mutable, as the catalogue gives them', () => {
    for (const [element, signs] of Object.entries(TRIPLICITY)) {
      expect(signs.map((n) => SIGNS.find((s) => s.name === n)!).map((s) => `${s.element} ${s.modality}`)).toEqual([`${element} cardinal`, `${element} fixed`, `${element} mutable`]);
    }
  });
});

describe('signOpen', () => {
  it('opens no sign in Nigredo, the element levels standing alone (spec 19)', () => {
    expect(SIGNS.filter((s) => signOpen(initialState(), s.name))).toEqual([]);
  });

  it('opens only ♋ and ♌ on reaching Albedo, their rulers ☽ and ☉ being open from the start', () => {
    expect(SIGNS.filter((s) => signOpen(albedo(), s.name)).map((s) => s.name)).toEqual(['Cancer', 'Leo']);
  });

  it('opens ♊ and ♍ when ☿ is unsealed by conquering its sanctum', () => {
    const s = inAlbedo(conquerSanctum('Mercury'));
    expect(SIGNS.filter((x) => signOpen(s, x.name)).map((x) => x.name)).toEqual(['Gemini', 'Cancer', 'Leo', 'Virgo']);
  });

  it('opens ♉ and ♎ when ♀ is unsealed by conquering its sanctum', () => {
    const s = inAlbedo(conquerSanctum('Venus'));
    expect(SIGNS.filter((x) => signOpen(s, x.name)).map((x) => x.name)).toEqual(['Taurus', 'Cancer', 'Leo', 'Libra']);
  });
});

describe('signCost', () => {
  it('starts at each base cost: ♌ 50, ♋ 80, ♊ 2 000, ♍ 3 500, ♉ 6 000, ♎ 9 000', () => {
    const s = albedo();
    expect((['Leo', 'Cancer', 'Gemini', 'Virgo', 'Taurus', 'Libra'] as const).map((x) => cost(s, x))).toEqual([50, 80, 2000, 3500, 6000, 9000]);
  });

  it('grows ×1.6 a level: Leo at levels 1, 2 and 3 costs 80, 128 and 204.8', () => {
    const at = (level: number): GameState => ({ ...albedo(), zodiac: { Leo: level } });
    expect(cost(at(1), 'Leo')).toBeCloseTo(80);
    expect(cost(at(2), 'Leo')).toBeCloseTo(128);
    expect(cost(at(3), 'Leo')).toBeCloseTo(204.8);
  });

  it('prices every sign, ♑ and ♒ for when ♄ is unsealed (spec 07)', () => {
    for (const { name } of SIGNS) expect(signCost(albedo(), name), name).not.toBeNull();
    expect(cost(albedo(), 'Capricorn')).toBeGreaterThan(cost(albedo(), 'Pisces')!);
  });
});

describe('buySign', () => {
  /** `state` holding `n` honey, with whatever that reveals already revealed, so a no-op is the very same state. */
  const withHoney = (n: number, state: GameState = albedo()): GameState => reveal({ ...state, honey: D(n) });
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
      'with an honesty report owed': [withHoney(1000, { ...albedo(), honesty: { ...NONE_AWAY, awaySeconds: 60 } }), 'Leo'],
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

/**
 * The total of Leo's next `k` levels from `from`, each as signCost charges it
 * (×1.6 a level is not exact in floating point: level 2 is 128.00000000000003).
 */
const leoTotal = (from: number, k: number): number =>
  Array.from({ length: k }, (_, i) => toNumber(signCost({ zodiac: { Leo: from + i } }, 'Leo')!)).reduce((a, b) => a + b, 0);

describe('maxBuy', () => {
  const withHoney = (n: number, state: GameState = albedo()): GameState => reveal({ ...state, honey: D(n) });

  // Leo from level 0: 50, 80, 128, 204.8, so two levels total 130 and three 258.
  it('buys k levels with honey exactly their total, and k − 1 with one less', () => {
    expect(maxBuy(withHoney(130), 'Leo')).toMatchObject({ count: 2 });
    expect(toNumber(maxBuy(withHoney(130), 'Leo').cost)).toBe(130);
    expect(maxBuy(withHoney(129), 'Leo')).toMatchObject({ count: 1 });
    expect(toNumber(maxBuy(withHoney(129), 'Leo').cost)).toBe(50);
  });

  it('counts from the sign’s current level', () => {
    // Leo 3: 204.8, then 327.68, together 532.48.
    const s = withHoney(leoTotal(3, 2) + 1e-9, { ...albedo(), zodiac: { Leo: 3 } });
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
  const withHoney = (n: number, state: GameState = albedo()): GameState => reveal({ ...state, honey: D(n) });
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
    const start = withHoney(5000, { ...albedo(), zodiac: { Cancer: 2 } });
    const max = buyMax(start, 'Cancer');
    let single = start;
    for (let i = 0; i < (max.zodiac.Cancer ?? 0) - 2; i++) single = one(single);
    expect(max.zodiac).toEqual(single.zodiac);
    expect(max.honey.eq(single.honey)).toBe(true);
  });

  describe('is a no-op, returning the same state,', () => {
    const cases: Record<string, [GameState, Sign]> = {
      'outside tending': [startFocus(withHoney(1000), 0), 'Leo'],
      'with an honesty report owed': [withHoney(1000, { ...albedo(), honesty: { ...NONE_AWAY, awaySeconds: 60 } }), 'Leo'],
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

describe('affordableCounts', () => {
  const withHoney = (n: number, state: GameState = albedo()): GameState => ({ ...state, honey: D(n) });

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
    expect(affordableCounts(withHoney(130, { ...albedo(), zodiac: { Leo: 1 } }))).toEqual({ Leo: 1, Cancer: 1 });
  });
});
