import { describe, expect, it } from 'vitest';
import { MILESTONES, STRATEGIES } from './registry';
import { runPace } from './run';
import { canTarget, hiveRates, initialState, signCost, signOpen, SIGNS, type GameState } from '../engine/engine';
import { add, D, sub, ZERO, type Num } from '../engine/num';

const placeAll = STRATEGIES.find((s) => s.id === 'place-all-allowance')!;

describe('the baseline place-all-allowance move', () => {
  it('puts Sol on B and Luna on A in the opening hive, so Sol routes through Luna', () => {
    expect(placeAll.tend(initialState(), 0).hive.contents).toEqual({
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
    });
  });

  it('places a Conduit like a non-source glyph, filling the gap on a source’s route', () => {
    // Allowance edited on the hive, as engine fixtures do: one Sol and one Conduit.
    const start = initialState();
    const state = { ...start, hive: { ...start.hive, allowance: { planets: { Sun: 1 }, sigils: { Conduit: 1 } } } };
    expect(placeAll.tend(state, 0).hive.contents).toEqual({
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'sigil', sigil: 'Conduit' },
    });
  });

  it('changes nothing once the allowance is all placed', () => {
    const placed = placeAll.tend(initialState(), 0);
    expect(placeAll.tend(placed, 0)).toBe(placed);
  });
});

describe('the planet-level milestones', () => {
  it('reaches ☉ level 1, ☽ level 1 and ☉ level 3 at their credited hours, beside the map’s targets', () => {
    const report = runPace({ hours: 15, milestones: MILESTONES, strategies: STRATEGIES });
    const levels = report.reached.filter((m) => m.id.startsWith('level-'));
    // Sessions alternate ☉, ☽ at 50 minutes each. ☉ reaches 0.5h in session 1,
    // ☽ in session 2; ☉ passes 3h (200 minutes) in its fourth session, session 7.
    expect(levels).toEqual([
      { id: 'level-sun-1', label: '☉ level 1', target: '0.5h on ☉', hours: 50 / 60 },
      { id: 'level-moon-1', label: '☽ level 1', target: '0.5h on ☽', hours: 100 / 60 },
      { id: 'level-sun-3', label: '☉ level 3', target: '3h on ☉', hours: 350 / 60 },
    ]);
  });
});

const targetMove = STRATEGIES.find((s) => s.id === 'target-nearest-conquerable-qliphah')!;

describe('the target-nearest-conquerable-qliphah move', () => {
  it('targets the first ring-1 qliphah a placed glyph diverts into, on the first seed', () => {
    // Sol on B (2,0), Luna on A (1,0). Ring 1 in cellsWithin order is
    // (-1,0), (-1,1), (0,-1), (0,1), (1,-1): the first three border no glyph,
    // so nothing would divert; (0,1) borders Luna on A.
    const placed = placeAll.tend(initialState(), 0);
    expect(targetMove.tend(placed, 0).hive.target).toEqual({ q: 0, r: 1 });
  });

  it('moves a glyph to border a qliphah nothing diverts into, so a default run conquers all of ring 1', () => {
    const { state } = runPace({ hours: 10, milestones: [], strategies: STRATEGIES });
    const ring1 = ['-1,0', '-1,1', '0,-1', '0,1', '1,-1'];
    expect([...state.hive.conquered].sort()).toEqual(expect.arrayContaining(ring1));
  });

  it('on ring 2 targets the qliphah it would conquer soonest, not a sanctum beside one weak glyph', () => {
    // Ring 1 falls by 4.17h. On ring 2, ☿ (0,-2) and ♀ (-2,0) each border one
    // ring-1 glyph; (1,1) borders the Sol chain from B, so it falls far sooner.
    const { state } = runPace({ hours: 4, milestones: [], strategies: STRATEGIES });
    expect(state.hive.conquered).toHaveLength(5);
    expect(canTarget(state, { q: 0, r: -2 }) && canTarget(state, { q: -2, r: 0 })).toBe(true);
    expect(state.hive.target).toEqual({ q: 1, r: 1 });
  });

  it('targets nothing when no bordering qliphah would take any qi', () => {
    const empty = initialState();
    expect(targetMove.tend(empty, 0)).toBe(empty);
  });

  it('leaves a target already set alone', () => {
    const targeted = targetMove.tend(placeAll.tend(initialState(), 0), 0);
    expect(targetMove.tend(targeted, 0)).toBe(targeted);
  });
});

describe('the conquest milestones', () => {
  it('registers First conquest, ☿ unsealed and ♀ unsealed beside the map’s targets', () => {
    const conquest = MILESTONES.filter((m) => ['first-conquest', 'unseal-mercury', 'unseal-venus'].includes(m.id));
    expect(conquest.map(({ id, label, target }) => ({ id, label, target }))).toEqual([
      { id: 'first-conquest', label: 'First conquest', target: '≤1h' },
      { id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h' },
      { id: 'unseal-venus', label: '♀ unsealed', target: '6–9h' },
    ]);
  });

  it('reaches First conquest in a default run', () => {
    const report = runPace({ hours: 3, milestones: MILESTONES, strategies: STRATEGIES });
    // Tending before the first session places Sol on B and Luna on A and
    // targets (0,1). Diverting 0.252 qi/s, the 1 000 resistance is met 3 968 s
    // into the target's visible flow: 3 000 s in session 1 absorb 756, and its
    // breather (×2) the rest, so it is first seen after session 1.
    expect(report.reached.find((m) => m.id === 'first-conquest')).toEqual({
      id: 'first-conquest',
      label: 'First conquest',
      target: '≤1h',
      hours: 50 / 60,
    });
  });
});

const buyMove = STRATEGIES.find((s) => s.id === 'buy-cheapest-affordable')!;

describe('the buy-cheapest-affordable move', () => {
  it('buys one level at a time of the open sign with the lowest next cost, zodiac order on a tie, until none is affordable', () => {
    // ☉ and ☽ open ♌ (50) and ♋ (80). 200 honey: ♌ for 50 (♌ next 80), then
    // ♋ and ♌ tie at 80 and ♋ comes first in the zodiac; 70 left is short of ♌'s 80.
    const state = { ...initialState(), honey: D(200) };
    const bought = buyMove.tend(state, 0);
    expect(bought.zodiac).toEqual({ Leo: 1, Cancer: 1 });
    expect(bought.honey.toNumber()).toBeCloseTo(70);
  });

  it('changes nothing when no open sign is affordable', () => {
    const state = { ...initialState(), honey: D(49) };
    expect(buyMove.tend(state, 0)).toBe(state);
  });
});

describe('the zodiac milestones', () => {
  const zodiac = MILESTONES.filter((m) => ['leo-bought', 'zodiac-outpaces-production'].includes(m.id));

  it('registers Leo bought and Zodiac outpaces production beside the map’s targets', () => {
    expect(zodiac.map(({ id, label, target }) => ({ id, label, target }))).toEqual([
      { id: 'leo-bought', label: 'Leo bought', target: 'tending after session 1 (map: ≤25 min)' },
      { id: 'zodiac-outpaces-production', label: 'Zodiac outpaces production', target: '~6h' },
    ]);
  });

  it('reaches Leo bought at the tending after the first session on the default seed', () => {
    const report = runPace({ hours: 1, milestones: MILESTONES, strategies: STRATEGIES });
    // The opening tending has no honey; session 1 makes thousands, and ♌ costs 50.
    expect(report.reached.find((m) => m.id === 'leo-bought')?.hours).toBe(50 / 60);
  });

  it('reports the crossover on the default seed within 15 hours, and neither ☿ nor ♀ unsealed', () => {
    const report = runPace({ hours: 15, milestones: MILESTONES, strategies: STRATEGIES });
    const at = (id: string) => report.reached.find((m) => m.id === id)?.hours;
    // The pace run recorded in docs/build-log.md (#57). Once per route, honey no
    // longer runs away, and ring 2's 1e6 resistance holds both sanctums until #58.
    expect(at('zodiac-outpaces-production')).toBe(300 / 60);
    expect(at('unseal-mercury')).toBeUndefined();
    expect(at('unseal-venus')).toBeUndefined();
  }, 30_000);

  const outpaces = zodiac[1]!;
  const after = (honey: number, cycle: [number, number]) => ({
    ...initialState(),
    honey: D(honey),
    history: [
      { kind: 'session' as const, at: 0, habit: 'h', credited: 3000, honey: D(cycle[0]) },
      { kind: 'breather' as const, at: 0, seconds: 600, honey: D(cycle[1]), released: D(0) },
    ],
  });

  it('is reached once the cheapest open sign costs more than the last cycle made and none is affordable', () => {
    // ♌ at 50 is the cheapest open sign; the cycle made 30 + 19 = 49.
    expect(outpaces.reached(after(10, [30, 19]))).toBe(true);
  });

  it('is not reached while the last cycle made at least the cheapest cost', () => {
    expect(outpaces.reached(after(10, [30, 20]))).toBe(false);
  });

  it('is not reached while a sign is still affordable, so the player has not yet bought', () => {
    expect(outpaces.reached(after(60, [30, 19]))).toBe(false);
  });

  it('is not reached before a whole cycle (a session and its breather) has run', () => {
    expect(outpaces.reached({ ...initialState(), honey: D(0) })).toBe(false);
  });
});

describe('sign levels over a 15h pace run (ADR 0004)', () => {
  const buy = STRATEGIES.find((s) => s.id === 'buy-cheapest-affordable')!;
  /** The cheapest open sign's next cost, or null when none can be bought. */
  const cheapest = (s: GameState): Num | null =>
    SIGNS.filter((x) => signOpen(s, x.name))
      .map((x) => signCost(s, x.name))
      .reduce<Num | null>((a, c) => (c === null ? a : a === null || c.lt(a) ? c : a), null);

  /**
   * Seed 42's 15h pace run with the buying move stepped one level at a time:
   * it is handed exactly the cheapest cost, so it buys that one level and no
   * more. Records honey/s before and after each level and the honey spent.
   */
  function stepped() {
    const ratios: number[] = [];
    let spent: Num = ZERO;
    const one = (s: GameState, at: number): GameState => {
      for (;;) {
        const cost = cheapest(s);
        if (cost === null || s.honey.lt(cost)) return s;
        const next = buy.tend({ ...s, honey: cost }, at);
        if (next.zodiac === s.zodiac) return s;
        const before = hiveRates(s).honey;
        if (before.gt(0)) ratios.push(hiveRates(next).honey.div(before).toNumber());
        spent = add(spent, cost);
        s = { ...next, honey: sub(s.honey, cost) };
      }
    };
    const strategies = STRATEGIES.map((x) => (x === buy ? { id: x.id, tend: one } : x));
    const report = runPace({ hours: 15, milestones: MILESTONES, strategies, seed: 42 });
    return { ratios, lifetime: add(report.state.honey, spent) };
  }

  it('never lets one level multiply honey/s by more than 1.375 (+25% to the ruler, +10% to the triplicity)', () => {
    const { ratios } = stepped();
    expect(ratios.length).toBeGreaterThan(10);
    expect(Math.max(...ratios)).toBeLessThanOrEqual(1.375 + 1e-9);
  }, 60_000);

  it('ends with lifetime honey below 1e12 on seed 42', () => {
    expect(stepped().lifetime.lt(1e12)).toBe(true);
  }, 60_000);
});
