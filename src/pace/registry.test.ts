import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYER_CHECKS, PLAYER_ROTATION, PLAYERS } from './registry';
import { runPace, type TendingMove } from './run';
import { paceFlags } from './checks';
import { PINS, runPin } from './pins';
import { canTarget, cheapestElementLevels, hiveRates, initialState, type GameState } from '../engine/engine';
import { TUNING } from '../engine/tuning';
import { add, D, sub, ZERO, type Num } from '../engine/num';
import { besideSaturn, saturnHive } from '../engine/saturn.test-helper';
import { besideSupernals, citrinitasState } from '../engine/abyss.test-helper';
import { budget } from '../test-budget';

describe('each player’s focus (spec 14)', () => {
  it('the plain player rotates across its habits; the searching player works one habit only', () => {
    expect(PLAYER_ROTATION).toEqual({ plain: 'rotate', searching: 'one' });
  });
});

describe('each player’s checks', () => {
  // ☿ at 2.5h, a tending that buys 7 levels at 2.5h, and allowance 9 against 4 open cells at 3.3h.
  const report = {
    reached: [{ id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', hours: 2.5 }],
    tendings: [
      { hours: 2.5, openCells: 4, glyphAllowance: 4, levelsBought: 7, unsealedCount: 0, swarms: 0, honeyRate: 4 },
      { hours: 3.3, openCells: 4, glyphAllowance: 9, levelsBought: 0, unsealedCount: 0, swarms: 0, honeyRate: 8 },
      // Swarms at 10h and 11h: an hour apart, the second hive never back at 8 honey/s.
      { hours: 10, openCells: 4, glyphAllowance: 4, levelsBought: 0, unsealedCount: 2, swarms: 1, honeyRate: 2 },
      { hours: 11, openCells: 4, glyphAllowance: 4, levelsBought: 0, unsealedCount: 2, swarms: 2, honeyRate: 9 },
    ],
  };

  it('holds both players to allowance, buying, the swarm interval and a worthwhile first swarm, and only the searching player to ☿ no earlier than 3h', () => {
    const common = [
      'glyph allowance 9 against 4 open cells at 3.3h',
      '7 zodiac levels bought in the tending at 2.5h',
      'swarm 2 at 11.0h, 1.0h after swarm 1, outside 4–8h',
      'second hive never reached the first hive’s peak 8 honey/s',
    ];
    expect(paceFlags(report, PLAYER_CHECKS.plain)).toEqual(common);
    expect(paceFlags(report, PLAYER_CHECKS.searching)).toEqual([...common, '☿ unsealed at 2.5h, before 3h']);
  });
});

describe('the planet-level milestones', () => {
  it('reaches ☉ level 1, ☽ level 1 and ☉ level 3 at their credited hours, beside the map’s targets', () => {
    const report = runPace({ hours: 15, milestones: MILESTONES, player: PLAYERS.plain });
    const levels = report.reached.filter((m) => m.id.startsWith('level-'));
    // Sessions alternate ☉, ☽ at 50 minutes each. ☉ reaches 0.5h in session 1,
    // ☽ in session 2; ☉ passes 3h (200 minutes) in its fourth session, session 7.
    expect(levels).toEqual([
      { id: 'level-sun-1', label: '☉ level 1', target: '0.5h on ☉', hours: 50 / 60 },
      { id: 'level-moon-1', label: '☽ level 1', target: '0.5h on ☽', hours: 100 / 60 },
      { id: 'level-sun-3', label: '☉ level 3', target: '5.5h on ☉', hours: 350 / 60 },
    ]);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player against Nigredo’s resistance table', (player) => {
  /** The first seed's ☿ sanctum, on a ring-2 edge cell. */
  const MERCURY = { q: -1, r: 2 };

  it('targets the ☿ sanctum at every tending from when it borders the hive until it is unsealed, in 3–5h', () => {
    const seen: { reachable: boolean; targeted: boolean }[] = [];
    const spy: TendingMove = {
      id: 'spy',
      tend: (s) => {
        if (s.unsealed.includes('Mercury')) return s;
        seen.push({ reachable: canTarget(s, MERCURY), targeted: s.hive.target?.q === MERCURY.q && s.hive.target.r === MERCURY.r });
        return s;
      },
    };
    const report = runPace({ hours: 15, milestones: MILESTONES, player: [...PLAYERS[player], spy] });
    expect(seen.some((t) => t.reachable)).toBe(true);
    expect(seen.filter((t) => t.reachable && !t.targeted)).toEqual([]);
    const mercury = report.reached.find((m) => m.id === 'unseal-mercury')!.hours;
    expect(mercury).toBeGreaterThanOrEqual(3);
    expect(mercury).toBeLessThanOrEqual(5);
  }, budget(30_000));
});

describe('the pace runs recorded for the #55 review fixes', () => {
  /** First conquest, ☿ and ♀ unsealed, in credited minutes (null if not reached), over 15h (`PINS.reviewFixes`). */
  const pin = PINS.reviewFixes;
  // docs/build-log.md (#55 review fixes): the plain player's Sol swap or
  // move reaches ☿ and ♀ on every seed under Nigredo's starting table.
  // Re-recorded with auto-targeting in every arc (#89), then with Nigredo's
  // table re-derived for it (ring 2 10 000, ♀ 20 000): ♀ at 6.7–7.5h.
  // Re-recorded by #125 (spec 15, paths by contact): ♀ at 5.8–8.3h, seed 42 before 6h (docs/build-log.md, #125).
  // Re-recorded by #133 (Nigredo's ring 2 7 000, ♀ 21 500): ♀ at 6.7–7.5h (docs/build-log.md, #133).
  // Re-recorded by #135 (☉'s practice; ring 2 8 000, ♀ 42 000): the plain player's hours unchanged, ♀ at 6.7–7.5h.
  // Re-recorded by #136 (the hive always has a target): the searching player's ♀ a cycle sooner on seeds 4 and 5.
  // Re-recorded by #186 (equal routes prefer the one past the target): the searching player's ♀ a cycle sooner on seed 42.
  const recorded = {
    plain: { 1: [50, 250, 450], 4: [50, 250, 450], 5: [50, 250, 400], 7: [50, 250, 400], 42: [50, 250, 400] },
    searching: { 1: [50, 250, 450], 4: [50, 250, 450], 5: [50, 250, 400], 7: [50, 250, 400], 42: [50, 250, 450] },
  } as const;

  for (const player of pin.players) {
    it.each(pin.seeds)(`${player} player, seed %i`, (seed) => {
      expect(pin.record(runPin({ ...pin.span, player, seed }).reached)).toEqual(recorded[player][seed]);
    }, budget(30_000));
  }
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
    const report = runPace({ hours: 3, milestones: MILESTONES, player: PLAYERS.plain });
    // Tending before the first session places Sol on B and Luna on A and
    // targets (1,-1), beside Luna on A. Diverting 0.252 qi/s, the 1 000 resistance is met 3 968 s
    // into the target's visible focus: 3 000 s in session 1 absorb 756, and its
    // breather (×2) the rest, so it is first seen after session 1.
    expect(report.reached.find((m) => m.id === 'first-conquest')).toEqual({
      id: 'first-conquest',
      label: 'First conquest',
      target: '≤1h',
      hours: 50 / 60,
    });
  });
});

describe('the ♂ milestone', () => {
  const mars = MILESTONES.find((m) => m.id === 'unseal-mars')!;

  it('registers ♂ unsealed beside the map’s target, within Albedo', () => {
    expect({ id: mars.id, label: mars.label, target: mars.target }).toEqual({ id: 'unseal-mars', label: '♂ unsealed', target: '15–60h' });
  });

  it('is recorded with the hive it fell in', () => {
    expect(mars.inHive).toBe(true);
  });

  it('is reached once ♂ is unsealed, and not before', () => {
    const s = initialState();
    expect(mars.reached({ ...s, swarms: 1, unsealed: ['Mercury', 'Venus'] })).toBe(false);
    expect(mars.reached({ ...s, swarms: 1, unsealed: ['Mercury', 'Venus', 'Mars'] })).toBe(true);
  });
});

describe('the ♃ milestone', () => {
  const jupiter = MILESTONES.find((m) => m.id === 'unseal-jupiter')!;

  it('registers ♃ unsealed beside the map’s target, within Albedo', () => {
    expect({ id: jupiter.id, label: jupiter.label, target: jupiter.target }).toEqual({ id: 'unseal-jupiter', label: '♃ unsealed', target: '15–60h' });
  });

  it('is recorded with the hive it fell in', () => {
    expect(jupiter.inHive).toBe(true);
  });

  it('is reached once ♃ is unsealed, and not before', () => {
    const s = initialState();
    expect(jupiter.reached({ ...s, swarms: 1, unsealed: ['Mercury', 'Venus', 'Mars'] })).toBe(false);
    expect(jupiter.reached({ ...s, swarms: 1, unsealed: ['Mercury', 'Venus', 'Jupiter'] })).toBe(true);
  });
});

describe('the ♄ sanctum milestone', () => {
  const saturn = MILESTONES.find((m) => m.id === 'reach-saturn-sanctum')!;

  it('registers ♄ sanctum reached beside the arc’s target', () => {
    expect({ id: saturn.id, label: saturn.label, target: saturn.target }).toEqual({ id: 'reach-saturn-sanctum', label: '♄ sanctum reached', target: '50–60h' });
  });

  it('is reached once the ♄ sanctum borders an open cell, and not while it is only mapped', () => {
    expect(saturn.reached(saturnHive())).toBe(false);
    expect(saturn.reached(besideSaturn().state)).toBe(true);
  });
});

describe('the ♄ milestone', () => {
  const saturn = MILESTONES.find((m) => m.id === 'unseal-saturn')!;

  it('registers ♄ unsealed beside the map’s target, where Citrinitas begins', () => {
    expect({ id: saturn.id, label: saturn.label, target: saturn.target }).toEqual({ id: 'unseal-saturn', label: '♄ unsealed', target: '~60h' });
  });

  it('is recorded with the hive it fell in', () => {
    expect(saturn.inHive).toBe(true);
  });

  it('is reached once ♄ is unsealed, and not while its sanctum is only reached', () => {
    const { state } = besideSaturn();
    expect(saturn.reached(state)).toBe(false);
    expect(saturn.reached({ ...state, unsealed: [...state.unsealed, 'Saturn'] })).toBe(true);
  });
});

const buyMove = PLAYERS.plain.find((s) => s.id === 'buy-cheapest-affordable')!;

describe('the buy-cheapest-affordable move', () => {
  it('buys one element level at a time in Nigredo, the lowest next cost first, the five’s order on a tie, until none is affordable', () => {
    // 200 honey: raw qi for 50 (next 80), then 🜂, 🜄 and raw tie at 80 and 🜂
    // comes first; 70 left is short of 80. No sign: none opens before Albedo (#207).
    const state = { ...initialState(), honey: D(200) };
    const bought = buyMove.tend(state, 0);
    expect(bought.elements).toEqual({ Raw: 1, Fire: 1 });
    expect(bought.zodiac).toEqual({});
    expect(bought.honey.toNumber()).toBeCloseTo(70);
  });

  it('buys the open signs too from Albedo, element levels first on a tie (#207)', () => {
    // 200 honey: raw qi and ♌ tie at 50, then 🜂 at 80 comes before the rest; 20 left.
    const bought = buyMove.tend({ ...initialState(), swarms: 1, honey: D(200) }, 0);
    expect(bought.elements).toEqual({ Raw: 1, Fire: 1 });
    expect(bought.zodiac).toEqual({ Leo: 1 });
    expect(bought.honey.toNumber()).toBeCloseTo(20);
  });

  it('changes nothing when no element level is affordable', () => {
    const state = { ...initialState(), honey: D(49) };
    expect(buyMove.tend(state, 0)).toBe(state);
  });
});

describe('the zodiac milestones', () => {
  const zodiac = MILESTONES.filter((m) => ['first-element-level', 'zodiac-outpaces-production'].includes(m.id));

  it('registers First element level bought and Zodiac outpaces production beside the map’s targets', () => {
    expect(zodiac.map(({ id, label, target }) => ({ id, label, target }))).toEqual([
      { id: 'first-element-level', label: 'First element level bought', target: 'tending after session 1 (map: ≤25 min)' },
      { id: 'zodiac-outpaces-production', label: 'Zodiac outpaces production', target: 'recorded, not tuned' },
    ]);
  });

  it('reaches First element level bought at the tending after the first session on the default seed', () => {
    const report = runPace({ hours: 1, milestones: MILESTONES, player: PLAYERS.plain });
    // The opening tending has no honey; session 1 makes thousands, and raw qi’s first level costs 50.
    expect(report.reached.find((m) => m.id === 'first-element-level')?.hours).toBe(50 / 60);
  });

  it('is not reached in 40h on the default seed for the plain player, who swarms and so clears the zodiac', () => {
    const report = runPace({ hours: 40, milestones: MILESTONES, player: PLAYERS.plain });
    const at = (id: string) => report.reached.find((m) => m.id === id)?.hours;
    // docs/build-log.md (#63): the first swarm, at 10.8h, comes before the
    // crossover #55 recorded at 26.7h, and each hive after it swarms again
    // before its zodiac outpaces production.
    expect(at('zodiac-outpaces-production')).toBeUndefined();
  }, budget(60_000));

  const outpaces = zodiac[1]!;
  const after = (honey: number, cycle: [number, number]) => ({
    ...initialState(),
    honey: D(honey),
    history: [
      { kind: 'session' as const, at: 0, habit: 'h', hour: null, credited: 3000, honey: D(cycle[0]) },
      { kind: 'breather' as const, at: 0, seconds: 600, honey: D(cycle[1]), released: D(0) },
    ],
  });

  it('is reached once the cheapest element level costs more than the last cycle made and none is affordable', () => {
    // Raw qi at 50 is the cheapest element level; the cycle made 30 + 19 = 49.
    expect(outpaces.reached(after(10, [30, 19]))).toBe(true);
  });

  it('is not reached while the last cycle made at least the cheapest cost', () => {
    expect(outpaces.reached(after(10, [30, 20]))).toBe(false);
  });

  it('is not reached while an element level is still affordable, so the player has not yet bought', () => {
    expect(outpaces.reached(after(60, [30, 19]))).toBe(false);
  });

  it('is not reached before a whole cycle (a session and its breather) has run', () => {
    expect(outpaces.reached({ ...initialState(), honey: D(0) })).toBe(false);
  });
});

describe('element levels over a 15h pace run (ADR 0004)', () => {
  const buy = PLAYERS.searching.find((s) => s.id === 'buy-cheapest-affordable')!;
  /** The cheapest element level's next cost. */
  const cheapest = (s: GameState): Num | null => cheapestElementLevels(s)[0]?.cost ?? null;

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
        if (next.elements === s.elements) return s;
        const before = hiveRates(s).honey;
        if (before.gt(0)) ratios.push(hiveRates(next).honey.div(before).toNumber());
        spent = add(spent, cost);
        s = { ...next, honey: sub(s.honey, cost) };
      }
    };
    const player = PLAYERS.searching.map((x) => (x === buy ? { id: x.id, tend: one } : x));
    const report = runPace({ hours: 15, milestones: MILESTONES, player, seed: 42 });
    return { ratios, lifetime: add(report.state.honey, spent) };
  }

  it('never lets one level multiply honey/s by more than 1.25 (+25% to one element’s worth)', () => {
    const { ratios } = stepped();
    expect(ratios.length).toBeGreaterThan(10);
    expect(Math.max(...ratios)).toBeLessThanOrEqual(1.25 + 1e-9);
  }, budget(60_000));

  it('ends with lifetime honey below 1e12 on seed 42', () => {
    expect(stepped().lifetime.lt(1e12)).toBe(true);
  }, budget(60_000));
});

describe('the First swarm milestone', () => {
  it('is registered beside the map’s 8–10h', () => {
    const swarm = MILESTONES.find((m) => m.id === 'first-swarm')!;
    expect({ label: swarm.label, target: swarm.target }).toEqual({ label: 'First swarm', target: '8–10h' });
  });

  // docs/build-log.md (#63, re-recorded by #89 and its re-derived tables):
  // recorded, not tuned. Credited minutes of the tending at which each player
  // first swarmed, over 20h. Re-recorded by #125 (spec 15, paths by contact), by #133 (its re-derived tables), and by
  // #135 (☉'s practice and its re-derived tables), and by #136 (the hive always has a target: the searching player
  // swarms 2.5h sooner on seeds 4 and 5). Re-recorded by #186 (equal routes prefer the one past the target): the plain
  // player swarms first at 8.3h on seed 5 and 9.2h on seed 42, the searching player sooner on seeds 5 and 42.
  const recorded = {
    plain: { 1: 600, 4: 600, 5: 500, 7: 550, 42: 550 },
    searching: { 1: 650, 4: 550, 5: 500, 7: 550, 42: 500 },
  } as const;

  // The credited minute of the first swarm over 20h (`PINS.firstSwarm`).
  const pin = PINS.firstSwarm;
  for (const player of pin.players) {
    it.each(pin.seeds)(`${player} player, seed %i`, (seed) => {
      expect(pin.record(runPin({ ...pin.span, player, seed }).reached)).toBe(recorded[player][seed]);
    }, budget(60_000));
  }
});

describe('Nigredo’s table re-derived for ☉’s practice (#135), Albedo’s for routes past the target (#186 and its pace fixes)', () => {
  // docs/build-log.md (#135, #186): the scans against the plain player (ADR 0005), its ☉ habit in the rotation, with the searching guard on ♂.
  it('holds Nigredo’s ring 2 at 8 000 with ☿ 24 000 and ♀ 42 000, Albedo’s ring 2 at 53 500 and ring 3 at 43 000 with ☿ 24 000, ♀ 18 000, ♂ ×16, ♃ ×72 and ♄ ×200, and saturnJelly 395', () => {
    const nigredo = TUNING.resistance.Nigredo;
    expect(nigredo.rings).toEqual([1_000, 8_000]);
    expect([nigredo.sanctums.Mercury, nigredo.sanctums.Venus].map((m) => Math.round(m! * nigredo.rings[1]!))).toEqual([24_000, 42_000]);
    expect(TUNING.resistance.Albedo.rings).toEqual([1_000, 53_500, 43_000]);
    expect(TUNING.resistance.Albedo.sanctums).toEqual({ Mercury: 48 / 107, Venus: 36 / 107, Mars: 16, Jupiter: 72, Saturn: 200 });
    expect(TUNING.saturnJelly).toBe(395);
  });
});

describe('the Abyss milestones', () => {
  const reached = MILESTONES.find((m) => m.id === 'abyss-reached')!;
  const crossed = MILESTONES.find((m) => m.id === 'abyss-crossed')!;

  it('register Abyss reached and Abyss crossed, the crossing beside the spec’s 125–145h, after ♄ unsealed', () => {
    expect([reached, crossed].map((m) => ({ id: m.id, label: m.label, target: m.target }))).toEqual([
      { id: 'abyss-reached', label: 'Abyss reached', target: 'recorded, not tuned' },
      { id: 'abyss-crossed', label: 'Abyss crossed', target: '125–145h' },
    ]);
    const ids = MILESTONES.map((m) => m.id);
    expect(ids.indexOf('abyss-reached')).toBeGreaterThan(ids.indexOf('unseal-saturn'));
    // The Supernals' first two points (#36) fall between reaching and crossing.
    expect(ids.slice(ids.indexOf('abyss-reached'), ids.indexOf('abyss-crossed') + 1)).toEqual(['abyss-reached', 'binah-lit', 'chokmah-lit', 'abyss-crossed']);
  });

  it('reach the Abyss once the Supernals sanctum borders the hive, and cross it once it is conquered', () => {
    expect(reached.reached(citrinitasState())).toBe(false);
    expect(reached.reached(besideSupernals().state)).toBe(true);
    expect(crossed.reached(besideSupernals().state)).toBe(false);
    expect(crossed.reached({ ...citrinitasState(), abyssCrossed: true })).toBe(true);
  });
});
