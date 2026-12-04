/** The Regrowth vow (spec 17, #195): every qliphah regrows a share of its resistance while the hive produces; fulfilled, qi beyond a resistance carries into the next target. */
import { describe, expect, it } from 'vitest';
import { absorbedShare, apply, hexOf, hiveRates, keyOf, TUNING, type GameState } from './engine';
import type { CellState } from './hive';

type Sealed = Extract<CellState, { kind: 'sealed' }>;
import { D } from './num';
import { acted, all, cleared, edited, focusing, holding, inBivouac, inBreather, laid, owingReport, passed, scenario, unsealed, vowed, vowsSetAside, type Step } from './scenario.test-helper';

/** A hive founded bound by `vows`, a Sol on 1,0. */
const bound = (...vows: Parameters<typeof vowed>): Step => all(unsealed('Mercury', 'Venus'), inBivouac(), vowed(...vows), acted({ type: 'found', at: 0 }), laid({ '1,0': 'Sol' }));

/** A sealed qliphah no glyph borders: ring 2, away from 1,0. */
const far = (s: GameState) => {
  const c = Object.keys(s.hive.cells).map(hexOf).find((c) => s.hive.cells[keyOf(c)]?.kind === 'sealed' && Math.max(Math.abs(c.q), Math.abs(c.r), Math.abs(-c.q - c.r)) === 2 && Math.abs(c.q + 1) + Math.abs(c.r) > 3)!;
  return c;
};

describe('Regrowth: the hardship', () => {
  it('a qliphah regrows its share of resistance per hour of focus', () => {
    const s0 = scenario(bound('Regrowth'));
    const cell = far(s0);
    const s = scenario(bound('Regrowth'), holding(cell, 0.5), focusing(null), passed(3600));
    expect(absorbedShare(s, cell)).toBeCloseTo(0.5 - TUNING.vows.Regrowth.share);
  });
});

describe('Regrowth: when it acts', () => {
  const halfHeld = (...steps: Step[]) => {
    const cell = far(scenario(bound('Regrowth')));
    return { cell, s: scenario(bound('Regrowth'), holding(cell, 0.5), ...steps) };
  };

  it('a hive not bound by it regrows nothing', () => {
    const cell = far(scenario(bound()));
    const s = scenario(bound(), holding(cell, 0.5), focusing(null), passed(3600));
    expect(absorbedShare(s, cell)).toBe(0.5);
  });

  it('regrows nothing in tending', () => {
    const { cell, s } = halfHeld(passed(3600));
    expect(absorbedShare(s, cell)).toBe(0.5);
  });

  it('regrows in a breather, at its share per hour', () => {
    const { cell, s } = halfHeld(inBreather(0));
    expect(s.session.mode).toBe('breather');
    const after = passed(60)(s);
    expect(absorbedShare(s, cell) - absorbedShare(after, cell)).toBeCloseTo(TUNING.vows.Regrowth.share / 60, 6);
  });

  it('never past full resistance', () => {
    const cell = far(scenario(bound('Regrowth')));
    const s = scenario(bound('Regrowth'), holding(cell, TUNING.vows.Regrowth.share / 2), focusing(null), passed(3600));
    expect(absorbedShare(s, cell)).toBe(0);
    expect(s.absorbed[keyOf(cell)]).toBeUndefined();
  });

  it('hidden focus answered Working regrows over its held time; Not working, not at all', () => {
    const { cell, s } = halfHeld(owingReport(0));
    expect(absorbedShare(s, cell)).toBe(0.5);
    const held = s.honesty!.awaySeconds;
    expect(absorbedShare(apply(s, { type: 'answerHonesty', working: true, at: 0 }), cell)).toBeCloseTo(0.5 - (TUNING.vows.Regrowth.share * held) / 3600);
    expect(absorbedShare(apply(s, { type: 'answerHonesty', working: false, at: 0 }), cell)).toBe(0.5);
  });
});

describe('Regrowth: the race', () => {
  /** The target's resistance, the qi/s diverted into it in focus, and what it regrows. */
  const race = (s: GameState) => {
    const t = s.hive.target!;
    const at = s.hive.cells[keyOf(t)];
    if (at?.kind !== 'sealed') throw new Error('no target');
    return { t, resistance: at.resistance.toNumber(), diverted: hiveRates(s, 'focus').diversion[keyOf(t)]!.toNumber() };
  };

  it('the target falls at its net rate: diverted less regrowing', () => {
    const s0 = scenario(bound('Regrowth'), focusing(null));
    const { t, resistance, diverted } = race(s0);
    const regrow = (resistance * TUNING.vows.Regrowth.share) / 3600;
    expect(diverted).toBeGreaterThan(regrow);
    const plain = resistance / diverted;
    const raced = resistance / (diverted - regrow);
    expect(scenario(bound(), focusing(null), passed(plain + 1)).hive.conquered).toContain(keyOf(t));
    const bound1 = scenario(bound('Regrowth'), focusing(null), passed(plain + 1));
    expect(bound1.hive.conquered).not.toContain(keyOf(t));
    expect(absorbedShare(bound1, t)).toBeCloseTo((diverted - regrow) * (plain + 1) / resistance, 3);
    expect(scenario(bound('Regrowth'), focusing(null), passed(raced + 1)).hive.conquered).toContain(keyOf(t));
  });
});

describe('Regrowth: a wall', () => {
  it('a target regrowing faster than the hive diverts into it is never conquered, and loses what it held', () => {
    const s0 = scenario(bound('Regrowth'), focusing(null));
    const t = s0.hive.target!;
    const d = hiveRates(s0, 'focus').diversion[keyOf(t)]!;
    // A resistance the hive's diversion cannot outpace: it regrows twice what is diverted into it.
    const wall = (2 * d.toNumber() * 3600) / TUNING.vows.Regrowth.share;
    const walled = edited((s) => ({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(t)]: { ...(s.hive.cells[keyOf(t)] as Sealed), resistance: D(wall) } } } }));
    const s = scenario(bound('Regrowth'), walled, holding(t, 0.5), focusing(null), passed(1800));
    expect(s.hive.conquered).not.toContain(keyOf(t));
    expect(absorbedShare(s, t)).toBeCloseTo(0.5 - TUNING.vows.Regrowth.share / 4, 6);
  });
});

describe('Regrowth fulfilled: qi beyond a resistance carries into the next target', () => {
  /** A hive founded after one bound by Regrowth conquered every cell it maps, the vow set aside, `rewarding` whether its reward acts. */
  const after = (rewarding: boolean): GameState =>
    scenario(
      bound(...(rewarding ? (['Regrowth'] as const) : [])),
      cleared,
      inBivouac(),
      ...(rewarding ? [vowsSetAside('Regrowth')] : []),
      acted({ type: 'found', at: 0 }),
      laid({ '1,0': 'Sol' }),
    );

  it('held diversion beyond the target is absorbed by the next target', () => {
    const base = after(true);
    expect(base.vows.rewards).toEqual(['Regrowth']);
    expect(base.vows.taken).toEqual([]);
    const t = base.hive.target!;
    const owing = all(holding(t, 0.99), owingReport(0));
    const s = owing(base);
    const held = s.honesty!.diverted;
    const left = (s.hive.cells[keyOf(t)] as Sealed).resistance.toNumber() * 0.01;
    expect(held.toNumber()).toBeGreaterThan(left);
    const answered = apply(s, { type: 'answerHonesty', working: true, at: 0 });
    expect(answered.hive.conquered).toContain(keyOf(t));
    const next = answered.hive.target!;
    expect(answered.absorbed[keyOf(next)]!.toNumber()).toBeCloseTo(held.toNumber() - left, 3);

    const plain = owing(after(false));
    expect(plain.honesty!.diverted.toNumber()).toBeCloseTo(left, 6);
    const plainAnswered = apply(plain, { type: 'answerHonesty', working: true, at: 0 });
    expect(plainAnswered.absorbed[keyOf(plainAnswered.hive.target!)]).toBeUndefined();
  });
});
