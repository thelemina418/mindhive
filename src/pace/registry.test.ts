import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYERS } from './registry';
import { runPace, type Strategy } from './run';
import { canTarget, initialState } from '../engine/engine';
import { D } from '../engine/num';

describe('the planet-level milestones', () => {
  it('reaches ☉ level 1, ☽ level 1 and ☉ level 3 at their credited hours, beside the map’s targets', () => {
    const report = runPace({ hours: 15, milestones: MILESTONES, strategies: PLAYERS.plain });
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

describe.each(['plain', 'searching'] as const)('the %s player on today’s model (the wall #55 describes)', (player) => {
  /** The first seed's ☿ sanctum. */
  const MERCURY = { q: 0, r: -2 };

  it('targets the ☿ sanctum at every tending once it borders the hive, and does not unseal ☿ in 15h', () => {
    const seen: { reachable: boolean; targeted: boolean }[] = [];
    const spy: Strategy = {
      id: 'spy',
      tend: (s) => {
        seen.push({ reachable: canTarget(s, MERCURY), targeted: s.hive.target?.q === 0 && s.hive.target.r === -2 });
        return s;
      },
    };
    const report = runPace({ hours: 15, milestones: MILESTONES, strategies: [...PLAYERS[player], spy] });
    expect(seen.some((t) => t.reachable)).toBe(true);
    expect(seen.filter((t) => t.reachable && !t.targeted)).toEqual([]);
    expect(report.unreached.map((m) => m.id)).toContain('unseal-mercury');
  }, 30_000);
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
    const report = runPace({ hours: 3, milestones: MILESTONES, strategies: PLAYERS.plain });
    // Tending before the first session places Sol on B and Luna on A and
    // targets (1,-1), beside Luna on A. Diverting 0.252 qi/s, the 1 000 resistance is met 3 968 s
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

const buyMove = PLAYERS.plain.find((s) => s.id === 'buy-cheapest-affordable')!;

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
    const report = runPace({ hours: 1, milestones: MILESTONES, strategies: PLAYERS.plain });
    // The opening tending has no honey; session 1 makes thousands, and ♌ costs 50.
    expect(report.reached.find((m) => m.id === 'leo-bought')?.hours).toBe(50 / 60);
  });

  it('reports the crossover on the default seed for the plain player', () => {
    const report = runPace({ hours: 15, milestones: MILESTONES, strategies: PLAYERS.plain });
    // The pace run recorded in docs/build-log.md (#56).
    expect(report.reached.find((m) => m.id === 'zodiac-outpaces-production')?.hours).toBe(300 / 60);
  });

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
