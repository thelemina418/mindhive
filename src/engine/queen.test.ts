import { describe, expect, it } from 'vitest';
import { advance, apply, disclosure, GOALS, grimoireEntries, hexOf, hiveRates, initialState, jellyGain, reveal, ring, queenCost, queenMaxBuy, TUNING, type GameState, type QueenItem } from './engine';
import { D, eq } from './num';
import { startFocus } from './focus.test-helper';

/** A state after a first swarm, in tending, holding `jelly` royal jelly and the given Queen levels. */
const withJelly = (jelly: number, queen: GameState['queen'] = {}): GameState => reveal({ ...initialState(), swarms: 1, royalJelly: D(jelly), queen });

const buy = (s: GameState, item: QueenItem, max = false) => apply(s, { type: 'buyQueen', item, max, at: 0 });

describe('queenCost', () => {
  it('is base × growth^level', () => {
    const { base, growth } = TUNING.queen.multiplier;
    expect(eq(queenCost(withJelly(0), 'multiplier')!, base)).toBe(true);
    expect(queenCost(withJelly(0, { multiplier: 2 }), 'multiplier')!.toNumber()).toBeCloseTo(base * growth * growth);
  });

  it('is null for an item at its cap', () => {
    expect(queenCost(withJelly(0, { kit: TUNING.queen.kit.cap! }), 'kit')).toBeNull();
  });
});

describe('buyQueen', () => {
  it('buys one level, spending exactly its cost', () => {
    const cost = queenCost(withJelly(0), 'startingHoney')!.toNumber();
    const after = buy(withJelly(cost + 1), 'startingHoney');
    expect(after.queen.startingHoney).toBe(1);
    expect(after.royalJelly.toNumber()).toBeCloseTo(1);
  });

  it('buys with jelly exactly equal to the cost', () => {
    const cost = queenCost(withJelly(0), 'conduit')!;
    const after = buy(withJelly(cost.toNumber()), 'conduit');
    expect(after.queen.conduit).toBe(1);
    expect(eq(after.royalJelly, 0)).toBe(true);
  });

  it.each([
    ['short of the cost', () => withJelly(queenCost(withJelly(0), 'kit')!.toNumber() - 0.5)],
    ['at the cap', () => withJelly(1e9, { kit: TUNING.queen.kit.cap! })],
    ['outside tending', () => startFocus(withJelly(1e9), 0)],
    ['with an honesty report owed', () => reveal({ ...withJelly(1e9), honesty: { awaySeconds: 60, held: D(0), tide: D(0), planets: {}, diverted: D(0), stone: D(0) } })],
  ])('is refused %s: the very same state', (_, make) => {
    const s = make();
    expect(buy(s, 'kit')).toBe(s);
    expect(buy(s, 'kit', true)).toBe(s);
  });
});

describe('queenMaxBuy', () => {
  /** The total of the next `k` levels of `item` from level 0. */
  const total = (item: QueenItem, k: number) => {
    let sum = 0;
    for (let l = 0; l < k; l++) sum += queenCost(withJelly(0, { [item]: l }), item)!.toNumber();
    return sum;
  };

  // Conduit's costs are whole (8, 16, 32 at base 8, ×2 a level), so their totals are exact in floating point.
  it('buys k levels with jelly exactly their total, and k − 1 with a hair less', () => {
    const exact = total('conduit', 2);
    expect(Number.isInteger(exact)).toBe(true);
    expect(queenMaxBuy(withJelly(exact), 'conduit')).toMatchObject({ count: 2 });
    expect(queenMaxBuy(withJelly(exact), 'conduit').cost.toNumber()).toBe(exact);
    expect(queenMaxBuy(withJelly(exact - 1e-6), 'conduit').count).toBe(1);
    const after = buy(withJelly(exact), 'conduit', true);
    expect(after.queen.conduit).toBe(2);
    expect(eq(after.royalJelly, 0)).toBe(true);
  });

  it('spends the same as that many single buys', () => {
    const one = (s: GameState) => buy(s, 'multiplier');
    const start = withJelly(40);
    const k = queenMaxBuy(start, 'multiplier').count;
    let singly = start;
    for (let i = 0; i < k; i++) singly = one(singly);
    const max = buy(start, 'multiplier', true);
    expect(max.queen).toEqual(singly.queen);
    expect(eq(max.royalJelly, singly.royalJelly)).toBe(true);
    expect(one(singly)).toBe(singly);
  });

  it('stops at the cap however much jelly there is', () => {
    const cap = TUNING.queen.kit.cap!;
    expect(queenMaxBuy(withJelly(1e12), 'kit')).toMatchObject({ count: cap });
    expect(buy(withJelly(1e12), 'kit', true).queen.kit).toBe(cap);
  });
});

/** A first hive past ☿ and ♀, in tending, with the given Queen levels: ready to swarm. */
const readyToSwarm = (queen: GameState['queen']): GameState => reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'], queen, royalJelly: D(7) });

const swarmed = (queen: GameState['queen']) => apply(readyToSwarm(queen), { type: 'swarm', at: 0 });

/** A Sol on A with its route to the Heart, so the hive makes honey. */
const withSol = (s: GameState): GameState => apply(s, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

describe('each Queen item on the next hive', () => {
  it('starting honey: the new hive opens with honey × L² honey', () => {
    expect(swarmed({ startingHoney: 3 }).honey.toNumber()).toBe(TUNING.queen.startingHoney.honey * 9);
    expect(swarmed({}).honey.toNumber()).toBe(0);
  });

  it('honey multiplier: honey at the Heart ×(1 + 0.25 × L), Tide untouched', () => {
    const plain = withSol(initialState());
    const two = hiveRates({ ...plain, queen: { multiplier: 2 } });
    expect(two.honey.toNumber()).toBeCloseTo(hiveRates(plain).honey.toNumber() * 1.5);
    expect(eq(two.tide, hiveRates(plain).tide)).toBe(true);
  });

  it('conquest multiplier: diverted qi counts ×(1 + step × L) against resistance, honey and Tide untouched', () => {
    const cell = { q: 1, r: -1 };
    const plain = apply(withSol(initialState()), { type: 'target', cell, at: 0 });
    const none = hiveRates(plain);
    const two = hiveRates({ ...plain, queen: { conquest: 2 } });
    expect(none.diversion['1,-1']!.toNumber()).toBeGreaterThan(0);
    expect(two.diversion['1,-1']!.toNumber()).toBeCloseTo(none.diversion['1,-1']!.toNumber() * (1 + 2 * TUNING.queen.conquest.step));
    expect(eq(two.honey, none.honey)).toBe(true);
    expect(eq(two.tide, none.tide)).toBe(true);
    // The honey multiplier does not reach conquest either.
    expect(eq(hiveRates({ ...plain, queen: { multiplier: 2 } }).diversion['1,-1']!, none.diversion['1,-1']!)).toBe(true);
  });

  it('Conduit: +L Conduit allowance in every hive after a swarm, and at once in this one when bought', () => {
    expect(swarmed({ conduit: 2 }).hive.allowance.sigils.Conduit).toBe(2);
    expect(swarmed({}).hive.allowance.sigils.Conduit ?? 0).toBe(0);
    const s = reveal({ ...readyToSwarm({}), royalJelly: D(1e6) });
    expect(apply(s, { type: 'buyQueen', item: 'conduit', max: false, at: 0 }).hive.allowance.sigils.Conduit).toBe(1);
  });

  it('starting kit: L ring-1 cells open, empty and not counted as conquests or jelly', () => {
    const next = swarmed({ kit: 3 });
    const plain = swarmed({});
    const opened = Object.keys(next.hive.cells).filter((k) => next.hive.cells[k]!.kind === 'open' && plain.hive.cells[k]!.kind !== 'open');
    expect(opened).toHaveLength(3);
    expect(opened.every((k) => ring(hexOf(k)) === 1)).toBe(true);
    expect(next.hive.contents).toEqual({});
    expect(next.hive.conquered).toEqual([]);
    expect(eq(jellyGain({ ...next, hiveHoney: D(1e6) }), 0)).toBe(true);
  });

  it('starting kit at its cap opens every ring-1 cell', () => {
    const next = swarmed({ kit: TUNING.queen.kit.cap! });
    const ring1 = Object.keys(next.hive.cells).filter((k) => ring(hexOf(k)) === 1);
    expect(ring1.every((k) => next.hive.cells[k]!.kind === 'open')).toBe(true);
  });

  it('keeps Queen levels and royal jelly across further swarms', () => {
    const queen = { startingHoney: 1, multiplier: 2, conduit: 1, kit: 2 };
    const once = swarmed(queen);
    const twice = apply(reveal({ ...once, unsealed: once.unsealed }), { type: 'swarm', at: 1 });
    expect(once.queen).toEqual(queen);
    expect(twice.queen).toEqual(queen);
    expect(twice.royalJelly.toNumber()).toBe(7);
  });
});

describe('the rates cache', () => {
  it('is keyed on the Queen levels as on the zodiac: a purchase misses, an unchanged state hits', () => {
    const s = withSol(initialState());
    const queen = { multiplier: 1 };
    const a = hiveRates({ ...s, queen });
    expect(hiveRates({ ...s, queen })).toBe(a);
    expect(hiveRates({ ...s, queen: { multiplier: 1 } })).not.toBe(a);
    const advanced = advance(s, 1, 'focus');
    expect(hiveRates(advance(advanced, 1, 'focus'))).toBe(hiveRates(advanced));
  });
});

describe('the Goal with a starting kit', () => {
  it('counts a ring-1 cell the kit opened as the shell beside the Heart', () => {
    const shell = GOALS.Albedo.find((g) => g.text === 'Conquer the shell beside the Heart')!;
    expect(shell.done(swarmed({}))).toBe(false);
    expect(shell.done(swarmed({ kit: 1 }))).toBe(true);
  });
});

describe('disclosure and the Grimoire', () => {
  it('disclose the Queen row and reveal its entry at the first swarm, never before', () => {
    const before = readyToSwarm({});
    expect(disclosure(before)).not.toContain('queen');
    expect(grimoireEntries(before).map((e) => e.concept)).not.toContain('Queen row');
    const after = swarmed({});
    expect(disclosure(after)).toContain('queen');
    expect(grimoireEntries(after).map((e) => e.concept)).toContain('Queen row');
    expect(disclosure(initialState())).toHaveLength(8);
  });
});
