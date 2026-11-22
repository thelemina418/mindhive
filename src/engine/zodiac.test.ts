import { describe, expect, it } from 'vitest';
import { apply, initialState, NONE_AWAY, reveal, signCost, signOpen, SIGNS, type GameState, type Sign } from './engine';
import { D, toNumber } from './num';
import { conquerSanctum } from './sanctum.test-helper';
import { startFlow } from './flow.test-helper';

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

  it('is null for a sign with no base cost yet', () => {
    for (const sign of ['Aries', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] as const) {
      expect(signCost(initialState(), sign), sign).toBeNull();
    }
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
      'outside tending': [startFlow(withHoney(1000), 0), 'Leo'],
      'with an honesty report owed': [withHoney(1000, { ...initialState(), honesty: { ...NONE_AWAY, awaySeconds: 60 } }), 'Leo'],
      'on a sealed sign': [withHoney(1e9), 'Gemini'],
      'on an open sign with no cost': [withHoney(1e9, { ...initialState(), unsealed: ['Mars'] }), 'Aries'],
      'when unaffordable': [withHoney(49), 'Leo'],
    };
    for (const [name, [state, sign]] of Object.entries(cases)) {
      it(name, () => {
        expect(buy(state, sign)).toBe(state);
      });
    }
  });
});
