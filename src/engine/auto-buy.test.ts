/** Zodiac auto-buy (spec 07, #23): Citrinitas buys element levels itself as honey is credited (spec 19). */
import { describe, expect, it } from 'vitest';
import { advanceTo, apply, buyCheapest, cheapestElementLevels, decanCost, DECANS, initialState, signCost, signOpen, SIGNS, type GameState, type Sign } from './engine';
import { buySign } from './zodiac';
import { D, div, gt, gte, pow, toNumber, type Num } from './num';
import { hiddenFocus, startFocus } from './focus.test-helper';
import { buyElement } from './elements';
import { budget } from '../test-budget';

/** A fresh game moved into Citrinitas: one swarm made and ♄ unsealed. ♑ and ♒ open, far beyond 200 honey. */
const citrinitas = (state: GameState = initialState()): GameState => ({ ...state, swarms: 1, unsealed: ['Saturn'] });

/** `state` in a visible focus session, holding `honey` by its end. */
const focusing = (state: GameState, honey: number): GameState => ({ ...startFocus(state, 0), honey: D(honey) });

describe('zodiac auto-buy', () => {
  it('in Citrinitas, buys at a visible session end one level at a time of an element level or open sign, cheapest first, element levels then zodiac order on a tie, until none is affordable', () => {
    // Raw qi and ♌ tie at 50: raw qi first, then ♌ (next 80 each). Then 🜂, 🜄, raw qi, ♋ and ♌ tie at 80
    // and 🜂 comes first; 20 left is short of 50. Signs act by their modality (#207).
    const ended = apply(focusing(citrinitas(), 200), { type: 'endFocus', at: 1 });
    expect(ended.elements).toEqual({ Raw: 1, Fire: 1 });
    expect(ended.zodiac).toEqual({ Leo: 1 });
    expect(toNumber(ended.honey)).toBeCloseTo(20);
  });

  it('buys no sign that is not open: none before its ruler is unsealed', () => {
    const ended = apply(focusing(citrinitas(), 1e9), { type: 'endFocus', at: 1 });
    expect(Object.keys(ended.zodiac).sort()).toEqual(['Aquarius', 'Cancer', 'Capricorn', 'Leo']);
  });

  it('buys at a breather ending, early or by itself', () => {
    const resting = apply({ ...citrinitas(), banked: 300 }, { type: 'takeBreather', at: 0 });
    const early = apply({ ...resting, honey: D(200) }, { type: 'endBreather', at: 1000 });
    expect(early.elements).toEqual({ Raw: 1, Fire: 1 });
    const clocked = { ...resting, clock: 0 };
    const byItself = advanceTo({ ...clocked, honey: D(200) }, 300_000);
    expect(byItself.session.mode).toBe('tending');
    expect(byItself.elements.Raw).toBeGreaterThan(0);
  });

  it('buys when a session runs out by itself', () => {
    // Overrun off: the session ends by itself at its plan.
    const s = { ...focusing(citrinitas(), 200), clock: 0, overrun: false };
    const ended = advanceTo(s, 25 * 60_000);
    expect(ended.session.mode).toBe('tending');
    expect(ended.elements.Raw).toBeGreaterThan(0);
  });

  it('with a report owed buys nothing, until it is answered Working', () => {
    const hidden = hiddenFocus(citrinitas(), 0);
    const owed = apply({ ...hidden, honey: D(200) }, { type: 'endFocus', at: 60_000 });
    expect(owed.honesty).not.toBeNull();
    expect(owed.elements).toEqual({});
    const working = apply(owed, { type: 'answerHonesty', working: true, at: 61_000 });
    expect(working.elements).toEqual({ Raw: 1, Fire: 1 });
  });

  it('buys nothing when the report is answered Not working, since nothing is credited', () => {
    const hidden = hiddenFocus(citrinitas(), 0);
    const owed = apply({ ...hidden, honey: D(200) }, { type: 'endFocus', at: 60_000 });
    expect(apply(owed, { type: 'answerHonesty', working: false, at: 61_000 }).elements).toEqual({});
  });

  it('buys nothing with the toggle off', () => {
    const ended = apply(focusing({ ...citrinitas(), autoBuy: false }, 200), { type: 'endFocus', at: 1 });
    expect(ended.elements).toEqual({});
    expect(toNumber(ended.honey)).toBe(200);
  });

  it('buys nothing before Citrinitas: in Nigredo or Albedo', () => {
    for (const swarms of [0, 1]) {
      const ended = apply(focusing({ ...initialState(), swarms }, 200), { type: 'endFocus', at: 1 });
      expect(ended.elements).toEqual({});
    }
  });

  it('never touches the Queen row, however much royal jelly is held', () => {
    const ended = apply(focusing({ ...citrinitas(), royalJelly: D(1e6) }, 200), { type: 'endFocus', at: 1 });
    expect(ended.queen).toEqual({});
    expect(toNumber(ended.royalJelly)).toBe(1e6);
  });
});

describe('setAutoBuy', () => {
  it('turns the toggle off and on, buying nothing itself', () => {
    const rich = { ...citrinitas(), honey: D(200) };
    const off = apply(rich, { type: 'setAutoBuy', on: false, at: 0 });
    expect(off.autoBuy).toBe(false);
    expect(off.elements).toEqual({});
    const on = apply(off, { type: 'setAutoBuy', on: true, at: 0 });
    expect(on.autoBuy).toBe(true);
    expect(on.elements).toEqual({});
  });

  it('changes nothing when the toggle is already so', () => {
    const s = initialState();
    expect(apply(s, { type: 'setAutoBuy', on: true, at: 0 })).toBe(s);
  });

  it('is on in a new game and kept across a swarm', () => {
    expect(initialState().autoBuy).toBe(true);
    const off = { ...initialState(), unsealed: ['Mercury', 'Venus'] as const, autoBuy: false };
    const swarmed = apply({ ...off, unsealed: [...off.unsealed] }, { type: 'swarm', at: 0 });
    expect(swarmed.swarms).toBe(1);
    expect(swarmed.autoBuy).toBe(false);
  });
});

describe('auto-buy past e308 (Multiplicatio, #54)', () => {
  /** Every sign open, holding 10^`e` honey, in tending. */
  const rich = (e: number): GameState => ({ ...citrinitas(), unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], honey: pow(10, e) });
  /** The rule bought one level at a time, as the auto-buy states it: the cheapest element level or open sign, element levels first on a tie. */
  const oneByOne = (state: GameState): GameState => {
    let s = state;
    for (;;) {
      const [element] = cheapestElementLevels(s);
      const sign = SIGNS.filter((x) => signOpen(s, x.name)).map((x) => ({ sign: x.name, cost: signCost(s, x.name)! })).reduce<{ sign: Sign; cost: Num } | null>((a, o) => (a === null || o.cost.lt(a.cost) ? o : a), null);
      const buySignNext = sign !== null && sign.cost.lt(element!.cost);
      const cost = buySignNext ? sign.cost : element!.cost;
      if (!gte(s.honey, cost)) return s;
      s = buySignNext ? buySign(s, sign.sign) : buyElement(s, element!.element);
    }
  };

  it('buys the same levels as one at a time, cheapest first', () => {
    const s = rich(60);
    const bought = buyCheapest(s);
    const slow = oneByOne(s);
    expect(bought.elements).toEqual(slow.elements);
    expect(bought.zodiac).toEqual(slow.zodiac);
    expect(div(bought.honey, slow.honey).toNumber()).toBeCloseTo(1, 6);
  });

  it('stays fast however much honey it holds, and leaves every next level unaffordable', () => {
    const t = performance.now();
    const bought = buyCheapest(rich(20_000));
    expect(performance.now() - t).toBeLessThan(budget(500));
    for (const { cost } of cheapestElementLevels(bought)) expect(gt(cost, bought.honey)).toBe(true);
    expect(gte(bought.honey, 0)).toBe(true);
  });
});

describe('buyCheapestDecans (the pace players\' decan buying, #62)', () => {
  /** Every sign open and all 36 decans revealed, as in Citrinitas, holding 10^`e` honey, in tending. */
  const rich = (e: number): GameState => ({
    ...citrinitas(),
    unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'],
    revealedDecans: DECANS.map((d) => d.decan),
    honey: pow(10, e),
  });
  /** The rule bought through `apply` one level at a time: the revealed decan whose next level costs least, DECANS order on a tie. */
  const oneByOne = (state: GameState): GameState => {
    let s = state;
    for (;;) {
      const offers = DECANS.filter((d) => s.revealedDecans.includes(d.decan)).map((d) => ({ decan: d.decan, cost: decanCost(s, d.decan) }));
      const cheapest = offers.reduce<(typeof offers)[number] | null>((a, o) => (a === null || o.cost.lt(a.cost) ? o : a), null);
      if (!cheapest || !gte(s.honey, cheapest.cost)) return s;
      s = apply(s, { type: 'buyDecan', decan: cheapest.decan, max: false, at: 0 });
    }
  };

  it('buys the same levels as one at a time through apply, cheapest first', () => {
    for (const e of [6, 45]) {
      const s = rich(e);
      const bought = apply(s, { type: 'buyCheapestDecans', at: 0 });
      const slow = oneByOne(s);
      expect(bought.decans, `1e${e}`).toEqual(slow.decans);
      expect(div(bought.honey, slow.honey).toNumber()).toBeCloseTo(1, 6);
    }
  });

  it('stays fast however much honey it holds, and leaves every next level unaffordable', () => {
    const t = performance.now();
    const bought = apply(rich(20_000), { type: 'buyCheapestDecans', at: 0 });
    expect(performance.now() - t).toBeLessThan(budget(500));
    for (const d of bought.revealedDecans) expect(gt(decanCost(bought, d), bought.honey)).toBe(true);
  });

  it('is refused outside tending or with a report owed: the very same state', () => {
    const focusing = startFocus(rich(60), 0);
    expect(apply(focusing, { type: 'buyCheapestDecans', at: 0 })).toBe(focusing);
    const owed = apply(hiddenFocus(rich(60), 0), { type: 'endFocus', at: 60_000 });
    expect(owed.honesty).not.toBeNull();
    expect(apply(owed, { type: 'buyCheapestDecans', at: 0 })).toBe(owed);
  });
});
