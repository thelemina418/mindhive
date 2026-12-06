/** Zodiac auto-buy (spec 07, #23): Citrinitas buys element levels and signs itself as honey is credited, the best honey/s for its price (spec 19, #209). */
import { describe, expect, it } from 'vitest';
import { advanceTo, apply, autoBuy, buyBest, buyCheapest, cheapestElementLevels, ELEMENT_LEVELS, elementCost, focusHoney, initialState, keyOf, purchaseGain, signCost, signOpen, SIGNS, type GameState, type Hex, type Purchase, type Sign } from './engine';
import { buySign } from './zodiac';
import { D, div, gt, gte, mul, pow, toNumber, type Num } from './num';
import { hiddenFocus, startFocus } from './focus.test-helper';
import { buyElement } from './elements';
import { budget } from '../test-budget';
import { FIXTURES } from '../fixtures/fixtures';
import { all, focusing as focusingFor, inAlbedo, laid, scenario, unsealed, withHoney, withPlanetTime, type Step } from './scenario.test-helper';

const A: Hex = { q: 1, r: 0 };
/** Sol alone beside the Heart: raw qi only, so only raw qi's level adds honey/s. */
const LONE_SOL = laid({ [keyOf(A)]: 'Sol' });
/** Sol behind Luna: Water qi, which 🜄 and ♋ (cardinal, Water) act on. */
const WATER = laid({ [keyOf(A)]: 'Luna', '2,0': 'Sol' });
/** Three Sols behind Lunas (Water qi), and a Sol alone (raw qi). */
const WATER_AND_RAW = all(
  withPlanetTime({ Sun: 100 * 3600, Moon: 100 * 3600 }),
  laid({ [keyOf(A)]: 'Luna', '2,0': 'Sol', '0,1': 'Luna', '0,2': 'Sol', '1,-1': 'Luna', '2,-2': 'Sol', '-1,0': 'Sol' }),
);
/** Into Citrinitas, where auto-buy runs: a swarm made and ♄ unsealed (♋ ♌ ♑ ♒ open). */
const inCitrinitas: Step = all(inAlbedo, unsealed('Saturn'));

/** `layout` (a lone Sol unless given) in Citrinitas. Raw qi costs 50, then 80, then 128. */
const citrinitas = (layout: Step = LONE_SOL): GameState => scenario(layout, inCitrinitas);

/** `state` in a visible focus session, holding `honey` by its end. */
const focusing = (state: GameState, honey: number): GameState => ({ ...startFocus(state, 0), honey: D(honey) });

/** `layout` in Citrinitas, ending a visible focus session holding `honey`. */
const ended = (layout: Step, honey: number): GameState =>
  apply(scenario(layout, inCitrinitas, focusingFor(25, 0), withHoney(honey)), { type: 'endFocus', at: 1 });

describe('zodiac auto-buy', () => {
  it('in Citrinitas, buys at a visible session end one level at a time, while one that adds honey/s is affordable: on a lone Sol, raw qi twice', () => {
    // 50 + 80 of 200; the next raw qi level costs 128.
    const after = apply(focusing(citrinitas(), 200), { type: 'endFocus', at: 1 });
    expect(after.elements).toEqual({ Raw: 2 });
    expect(after.zodiac).toEqual({});
    expect(toNumber(after.honey)).toBeCloseTo(70);
  });

  it('buys no sign that is not open: on Water qi ♋, never ♏ or ♓ before their rulers are unsealed', () => {
    const after = apply(focusing(citrinitas(WATER), 1e9), { type: 'endFocus', at: 1 });
    expect(Object.keys(after.zodiac)).toEqual(['Cancer']);
  });

  it('buys at a breather ending, early or by itself', () => {
    const resting = apply({ ...citrinitas(), banked: 300 }, { type: 'takeBreather', at: 0 });
    const early = apply({ ...resting, honey: D(200) }, { type: 'endBreather', at: 1000 });
    expect(early.elements).toEqual({ Raw: 2 });
    const clocked = { ...resting, clock: 0 };
    const byItself = advanceTo({ ...clocked, honey: D(200) }, 300_000);
    expect(byItself.session.mode).toBe('tending');
    expect(byItself.elements.Raw).toBeGreaterThan(0);
  });

  it('buys when a session runs out by itself', () => {
    // Overrun off: the session ends by itself at its plan.
    const s = { ...focusing(citrinitas(), 200), clock: 0, overrun: false };
    const after = advanceTo(s, 25 * 60_000);
    expect(after.session.mode).toBe('tending');
    expect(after.elements.Raw).toBeGreaterThan(0);
  });

  it('with a report owed buys nothing, until it is answered Working', () => {
    const hidden = hiddenFocus(citrinitas(), 0);
    const owed = apply({ ...hidden, honey: D(200) }, { type: 'endFocus', at: 60_000 });
    expect(owed.honesty).not.toBeNull();
    expect(owed.elements).toEqual({});
    const working = apply(owed, { type: 'answerHonesty', working: true, at: 61_000 });
    expect(working.elements.Raw).toBeGreaterThan(0);
  });

  it('buys nothing when the report is answered Not working, since nothing is credited', () => {
    const hidden = hiddenFocus(citrinitas(), 0);
    const owed = apply({ ...hidden, honey: D(200) }, { type: 'endFocus', at: 60_000 });
    expect(apply(owed, { type: 'answerHonesty', working: false, at: 61_000 }).elements).toEqual({});
  });

  it('buys nothing with the toggle off', () => {
    const after = apply(focusing({ ...citrinitas(), autoBuy: false }, 200), { type: 'endFocus', at: 1 });
    expect(after.elements).toEqual({});
    expect(toNumber(after.honey)).toBe(200);
  });

  it('buys nothing before Citrinitas: in Nigredo or Albedo', () => {
    for (const swarms of [0, 1]) {
      const after = apply(focusing({ ...scenario(LONE_SOL), swarms }, 200), { type: 'endFocus', at: 1 });
      expect(after.elements).toEqual({});
    }
  });

  it('never touches the Queen row, however much royal jelly is held', () => {
    const after = apply(focusing({ ...citrinitas(), royalJelly: D(1e6) }, 200), { type: 'endFocus', at: 1 });
    expect(after.queen).toEqual({});
    expect(toNumber(after.royalJelly)).toBe(1e6);
  });
});

describe('auto-buy takes the best honey/s for its price (#209)', () => {
  it('buys the level adding most honey/s per honey, not the cheapest: 🜄 at 80 before raw qi at 50 where both add', () => {
    const s = citrinitas(WATER_AND_RAW);
    // The premise: raw qi is cheaper, 🜄 gives more for its price.
    expect(toNumber(elementCost(s, 'Raw'))).toBeLessThan(toNumber(elementCost(s, 'Water')));
    const perHoney = (element: 'Raw' | 'Water') => toNumber(div(purchaseGain(s, { kind: 'element', element }), elementCost(s, element)));
    expect(perHoney('Water')).toBeGreaterThan(perHoney('Raw'));
    expect(ended(WATER_AND_RAW, 80).elements).toEqual({ Water: 1 });
  });

  it('buys nothing on a layout where no level adds honey/s, keeping the honey', () => {
    const after = ended(laid({}), 1e6);
    expect(after.elements).toEqual({});
    expect(after.zodiac).toEqual({});
    expect(toNumber(after.honey)).toBeGreaterThanOrEqual(1e6);
  });

  it('weighs the levels on the layout as it stands after each one, until every level that adds is beyond the honey left', () => {
    const s = citrinitas(WATER_AND_RAW);
    const bought = autoBuy(scenario(WATER_AND_RAW, inCitrinitas, withHoney(1e5)));
    expect(toNumber(focusHoney(bought))).toBeGreaterThan(toNumber(focusHoney(s)));
    for (const element of ['Raw', 'Water'] as const) expect(toNumber(elementCost(bought, element))).toBeGreaterThan(toNumber(bought.honey));
  });

  /** The rule as the glossary states it, weighing every level with `purchaseGain` (#201) before each one bought. */
  const weighedOneByOne = (state: GameState): GameState => {
    let s = state;
    for (;;) {
      const offers = [
        ...ELEMENT_LEVELS.map((element) => ({ p: { kind: 'element', element } as Purchase, cost: elementCost(s, element) })),
        ...SIGNS.filter((x) => signOpen(s, x.name)).map((x) => ({ p: { kind: 'sign', sign: x.name } as Purchase, cost: signCost(s, x.name)! })),
      ];
      let best: { p: Purchase; perHoney: Num } | null = null;
      for (const { p, cost } of offers) {
        const gain = purchaseGain(s, p);
        if (!gain.gt(0) || !gte(s.honey, cost)) continue;
        const perHoney = div(gain, cost);
        if (!best || perHoney.gt(best.perHoney)) best = { p, perHoney };
      }
      if (!best) return s;
      s = best.p.kind === 'element' ? buyElement(s, best.p.element) : buySign(s, best.p.sign);
    }
  };

  it('buys the same levels as weighing each with purchaseGain before each one, in the fullest Citrinitas Heart, in well under the time', () => {
    // Its levels cleared, holding ten minutes of honey: about a hundred levels to buy, two thirds of them signs.
    const s = { ...FIXTURES.citrinitas!(), elements: {}, zodiac: {} };
    const rich = { ...s, honey: mul(focusHoney(s), 600) };
    let t = performance.now();
    const bought = buyBest(rich);
    const fast = performance.now() - t;
    t = performance.now();
    const slow = weighedOneByOne(rich);
    const slowTime = performance.now() - t;
    expect(bought.elements).toEqual(slow.elements);
    expect(bought.zodiac).toEqual(slow.zodiac);
    expect(Object.values(bought.zodiac).length).toBeGreaterThan(0);
    expect(fast).toBeLessThan(slowTime * 0.75);
  }, 60_000);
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

  it('auto-buy, best for its price, stays fast too, and leaves every level that adds honey/s unaffordable', () => {
    const s = scenario(WATER_AND_RAW, inCitrinitas, withHoney(pow(10, 20_000)));
    const t = performance.now();
    const bought = autoBuy(s);
    expect(performance.now() - t).toBeLessThan(budget(1000));
    expect(bought.elements.Water).toBeGreaterThan(1000);
    for (const element of ['Raw', 'Water'] as const) expect(gt(elementCost(bought, element), bought.honey)).toBe(true);
    expect(gte(bought.honey, 0)).toBe(true);
  });
});
