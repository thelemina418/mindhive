/** Hardening (spec 17, #196): each conquest hardens the qliphoth bordering it; fulfilled, each conquest weakens them instead. */
import { describe, expect, it } from 'vitest';
import { keyOf, neighbours, TUNING, type GameState, type Hex } from './engine';
import { D } from './num';
import { acted, cleared, conquered, edited, holding, inBivouac, scenario, throughBivouac, unsealed, vowed, vowsSetAside, type Step } from './scenario.test-helper';

/** The qliphah conquered (NE of the Heart; E is an opening cell). */
const E: Hex = { q: 1, r: -1 };
/** A qliphah bordering `E` and `W`. */
const NE: Hex = { q: 0, r: -1 };
/** Another qliphah bordering `NE`. */
const W: Hex = { q: -1, r: 0 };
/** A qliphah bordering none of them. */
const FAR: Hex = { q: 0, r: 1 };

/** The resistance of the qliphah at `c`, as a number. */
const resistanceAt = (s: GameState, c: Hex): number => {
  const cell = s.hive.cells[keyOf(c)];
  if (cell?.kind !== 'sealed') throw new Error(`${keyOf(c)} is no qliphah`);
  return cell.resistance.toNumber();
};

/** A first hive past ☿ and ♀, founded with `steps` applied in the bivouac. */
const founded = (...steps: Step[]): GameState => scenario(unsealed('Mercury', 'Venus'), inBivouac(), ...steps, acted({ type: 'found', at: 0 }));

/** A hive whose Hardening is fulfilled and rewarding, and not taken. */
const rewarded = (): GameState =>
  scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Hardening'), acted({ type: 'found', at: 0 }), cleared, inBivouac(), vowsSetAside('Hardening'), acted({ type: 'found', at: 0 }));

/** The ratio each qliphah's resistance moved by when `E` fell, keyed by cell, for those bordering `E` and for `FAR`. */
const ratios = (s: GameState) => {
  const after = conquered(E)(s);
  const ratio = (c: Hex) => resistanceAt(after, c) / resistanceAt(s, c);
  return { bordering: neighbours(E).filter((n) => s.hive.cells[keyOf(n)]?.kind === 'sealed').map(ratio), far: ratio(FAR) };
};

describe('Hardening: the hardship', () => {
  it('a conquest hardens each qliphah bordering it by the fixed factor, and no other', () => {
    const { bordering, far } = ratios(founded(vowed('Hardening')));
    expect(bordering.length).toBeGreaterThan(0);
    for (const r of bordering) expect(r).toBeCloseTo(TUNING.vows.Hardening.harden, 9);
    expect(far).toBe(1);
  });

  it('each conquest beside a qliphah hardens it again, so the order of conquest matters', () => {
    // NE borders E and W: each conquest beside it hardens it again.
    const s = founded(vowed('Hardening'));
    const neFirst = resistanceAt(s, NE);
    expect(resistanceAt(conquered(E)(s), NE)).toBeCloseTo(neFirst * TUNING.vows.Hardening.harden, 6);
    const twice = conquered(E, W)(s);
    expect(resistanceAt(twice, NE)).toBeCloseTo(neFirst * TUNING.vows.Hardening.harden ** 2, 6);
  });

  it('leaves the qliphoth alone with no vow taken', () => {
    const { bordering, far } = ratios(founded());
    for (const r of bordering) expect(r).toBe(1);
    expect(far).toBe(1);
  });
});

describe('Hardening: the fulfilled reward', () => {
  it('is fulfilled and rewards the next hive', () => {
    const s = rewarded();
    expect(s.vows.fulfilled).toEqual(['Hardening']);
    expect(s.vows.rewards).toEqual(['Hardening']);
    expect(s.vows.taken).toEqual([]);
  });

  it('a conquest weakens each qliphah bordering it a little', () => {
    const { bordering, far } = ratios(rewarded());
    expect(bordering.length).toBeGreaterThan(0);
    for (const r of bordering) expect(r).toBeCloseTo(TUNING.vows.Hardening.weaken, 9);
    expect(TUNING.vows.Hardening.weaken).toBeLessThan(1);
    expect(far).toBe(1);
  });

  it('never leaves a bordering qliphah holding more qi than its resistance', () => {
    // A non-target qliphah full of qi is a state play cannot reach (Mem caps it at its resistance).
    const full = edited((s) => ({ ...s, absorbed: { ...s.absorbed, [keyOf(NE)]: D(resistanceAt(s, NE)) } }))(rewarded());
    const after = conquered(E)(full);
    expect(after.absorbed[keyOf(NE)]!.toNumber()).toBeCloseTo(resistanceAt(after, NE), 6);
  });

  it('conquers a bordering qliphah at once when the weakening leaves it no more resistance than the qi it holds', () => {
    // NE took qi as an earlier target, then the hive turned to E: weakened past what NE holds, it falls with E.
    const held = holding(NE, (1 + TUNING.vows.Hardening.weaken) / 2)(rewarded());
    const after = conquered(E)(held);
    expect(after.hive.cells[keyOf(NE)]).toEqual({ kind: 'open' });
    expect(after.hive.conquered).toContain(keyOf(NE));
    expect(after.absorbed[keyOf(NE)]).toBeUndefined();
  });

  it('leaves a bordering qliphah sealed when the weakening leaves it more resistance than the qi it holds', () => {
    const held = holding(NE, TUNING.vows.Hardening.weaken / 2)(rewarded());
    expect(conquered(E)(held).hive.cells[keyOf(NE)]?.kind).toBe('sealed');
  });

  it('hardship and reward together cancel to their product', () => {
    const both = scenario(
      unsealed('Mercury', 'Venus'),
      inBivouac(),
      vowed('Hardening'),
      acted({ type: 'found', at: 0 }),
      cleared,
      throughBivouac(),
    );
    expect(both.vows.taken).toEqual(['Hardening']);
    const { bordering } = ratios(both);
    const { harden, weaken } = TUNING.vows.Hardening;
    for (const r of bordering) expect(r).toBeCloseTo(harden * weaken, 9);
  });
});
