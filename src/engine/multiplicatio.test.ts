/** Multiplicatio (#54): after the first Stone, each Stone made multiplies every source's emission, and the next Stone grows. */
import { describe, expect, it } from 'vitest';
import { advance, apply, disclosure, fillStone, grimoireEntries, hiveRates, multiplicatio, reveal, stoneTotal, TUNING, type GameState } from './engine';
import { GOALS } from './goal';
import { createSaveStore } from '../save/store';
import { fakeStorage } from '../save/store.test-helper';
import { D, div, eq, fmt, gt, mul, pow, type Num } from './num';
import { afterSaturn, FOUR, laid } from './spirit.test-helper';
import { swarmsPaying } from './saturn.test-helper';

/** A history whose swarms have paid every stage's royal jelly (#63), so the first Stone can be completed. */
const PAID = swarmsPaying(Math.max(...TUNING.stone.jelly));

/** The FOUR layout in Rubedo with `stonesMade` Stones made, by editing the public state. */
const making = (stonesMade: number): GameState => laid(FOUR, { ...afterSaturn(), abyssCrossed: true, history: PAID, stonesMade });

describe('the multiplier', () => {
  it('is ×1 before any Stone, and after n Stones multiplier^(n(n+1)/2)', () => {
    const m = TUNING.stone.multiplier;
    expect(multiplicatio(making(0))).toEqual({ made: 0, multiplier: D(1) });
    expect(eq(multiplicatio(making(1)).multiplier, m)).toBe(true);
    expect(eq(multiplicatio(making(3)).multiplier, pow(m, 6))).toBe(true);
    expect(multiplicatio(making(3)).made).toBe(3);
  });

  it('multiplies what every source emits: honey, Spirit, Tide and diversion all scale', () => {
    // A qliphah beside Luna (1,0) as the target, so some qi is diverted.
    const targeting = (s: GameState): GameState => ({ ...s, hive: { ...s.hive, target: { q: 1, r: -1 } } });
    const before = hiveRates(targeting(making(0)));
    const after = hiveRates(targeting(making(2)));
    const x = pow(TUNING.stone.multiplier, 3);
    const scaled = (a: Num, b: Num) => gt(b, 0) && Math.abs(a.div(mul(b, x)).toNumber() - 1) < 1e-9;
    expect(scaled(after.spirit, before.spirit)).toBe(true);
    expect(scaled(after.bySource['3,-2']!, before.bySource['3,-2']!)).toBe(true);
    expect(scaled(after.tide, before.tide)).toBe(true);
    expect(scaled(after.diversion['1,-1']!, before.diversion['1,-1']!)).toBe(true);
  });
});

describe('the next Stone', () => {
  const { growth, multiplier } = TUNING.stone;

  it('grows by `growth` × the multiplier its Spirit is made at, from Stone to Stone', () => {
    // Stone 2 (index 1) is filled at ×10 after one Stone, so it needs 2 × 10 times the first.
    expect(eq(stoneTotal(1), mul(stoneTotal(0), growth * multiplier))).toBe(true);
    // Stone 3 at ×10^3 after two: 2² × 10³ times the first.
    expect(eq(stoneTotal(2), mul(stoneTotal(0), growth ** 2 * multiplier ** 3))).toBe(true);
  });

  it('takes `growth` times the hours of the last on the same hive, so each Stone takes longer', () => {
    const hours = (k: number) => div(stoneTotal(k), hiveRates(making(k)).spirit);
    for (const k of [0, 1, 2, 5, 20]) expect(div(hours(k + 1), hours(k)).toNumber()).toBeCloseTo(growth, 9);
  });

  it('begins again from Black: a completion leaves only its excess', () => {
    const made = fillStone({ stone: D(0), stonesMade: 0, history: PAID }, mul(stoneTotal(0), 1.000001));
    expect(made.stonesMade).toBe(1);
    expect(div(made.stone, stoneTotal(0)).toNumber()).toBeCloseTo(1e-6, 12);
  });
});

describe('past e308', () => {
  it('drives a fixture through Stones until its rates pass e308, every one finite and formatted', () => {
    // Each Stone in turn, its Spirit given at once: about a Stone per call, so this is fast.
    let s = making(0);
    while (!gt(hiveRates(s).spirit, '1e310')) s = { ...s, ...fillStone(s, stoneTotal(s.stonesMade)) };
    expect(s.stonesMade).toBe(25);
    const rates = hiveRates(s);
    for (const r of [rates.spirit, rates.honey, rates.tide]) expect(r.isFinite() && !r.isNan()).toBe(true);
    expect(fmt(rates.spirit)).toMatch(/^e3\d\d$/);
  });

  it('keeps going far past e308 with no Infinity, into the e and ee tiers', () => {
    // n(n+1)/2 ≈ 1.2e308 Stones' worth of exponent: n ≈ 1.55e154, whose square alone overflows a float.
    const far = hiveRates(making(1.55e154));
    expect(far.spirit.isFinite() && !far.spirit.isNan()).toBe(true);
    expect(fmt(far.spirit)).toBe('e1.2e308');
    // 1e200 Stones: an exponent of 5e399, itself past e308.
    const ee = hiveRates(making(1e200)).spirit;
    expect(ee.isFinite() && !ee.isNan()).toBe(true);
    expect(fmt(ee)).toBe('ee399');
  });

  it('keeps the Stones made and the multiplier through a swarm and a save round-trip', () => {
    const s: GameState = { ...making(30), unsealed: ['Mercury', 'Venus', 'Saturn'], stone: mul(stoneTotal(30), 0.5) };
    const swarmed = apply(s, { type: 'swarm', at: 0 });
    expect(swarmed.stonesMade).toBe(30);
    expect(eq(multiplicatio(swarmed).multiplier, pow(10, 465))).toBe(true);
    const store = createSaveStore(fakeStorage());
    const back = store.importText(store.exportText(advance(swarmed, 0, 'tending')));
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(back.state.stonesMade).toBe(30);
    expect(eq(back.state.stone, swarmed.stone)).toBe(true);
    expect(eq(multiplicatio(back.state).multiplier, multiplicatio(swarmed).multiplier)).toBe(true);
  });
});

describe('the Goal', () => {
  it('ends with Make the Stone again · n+1, never done, once a Stone is made', () => {
    const last = GOALS.Rubedo[GOALS.Rubedo.length - 1]!;
    expect(last.id).toBe('make-again');
    expect(last.done(making(40))).toBe(false);
    for (const n of [1, 2, 7]) expect(last.textFor!(making(n))).toBe(`Make the Stone again · ${n + 1}`);
  });
});

describe('disclosure and the Grimoire', () => {
  it('disclose Multiplicatio and reveal its entry at the first Stone, never before', () => {
    const before = reveal(making(0));
    expect(disclosure(before)).not.toContain('multiplicatio');
    expect(grimoireEntries(before).map((e) => e.concept)).not.toContain('Multiplicatio');
    const made = reveal(making(1));
    expect(disclosure(made)).toContain('multiplicatio');
    expect(grimoireEntries(made).map((e) => e.concept)).toContain('Multiplicatio');
  });
});
