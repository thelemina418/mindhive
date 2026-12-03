import { describe, expect, it } from 'vitest';
import { PLAYERS } from './registry';
import { runPace, type TendingMove } from './run';
import { apply, canSwarm, canTarget, divertedInto, cellsWithin, HIVE_RADIUS, initialState, isSession, QUEEN_ITEMS, queenCost, reveal, TUNING, type GameState } from '../engine/engine';
import { D, gt } from '../engine/num';
import { openToTheAbyss, supernals } from './citrinitas.test-helper';
import { budget } from '../test-budget';

/** The first hive past ☿ and ♀, in tending, with `conquered` cells taken in it (edited onto public state). */
const pastVenus = (conquered: string[]): GameState => {
  const s = initialState();
  return { ...s, unsealed: ['Mercury', 'Venus'], hive: { ...s.hive, conquered } };
};

describe.each(['plain', 'searching'] as const)('the %s player’s swarm', (player) => {
  const swarmMove = PLAYERS[player].find((m) => m.id === 'swarm-on-stall')!;

  it('comes first in its tending, before it buys, places or targets', () => {
    expect(PLAYERS[player][0]).toBe(swarmMove);
  });

  it('swarms, through apply, when it can and the hive conquered nothing since the last tending', () => {
    const last = pastVenus(['0,1', '1,-1']);
    const now = { ...last, credited: last.credited + 3000 };
    const swarmed = swarmMove.tend(now, 7_000, last);
    expect(swarmed.swarms).toBe(1);
    expect(swarmed.history.at(-1)).toMatchObject({ kind: 'swarm', at: 7_000 });
  });

  it('does not swarm while the hive is still conquering', () => {
    const last = pastVenus(['0,1']);
    const now = pastVenus(['0,1', '1,-1']);
    expect(swarmMove.tend(now, 0, last)).toBe(now);
  });

  it('swarms a hive that has just conquered its last qliphah, without waiting out a cycle', () => {
    const last = pastVenus(['0,1']);
    const now = pastVenus(['0,1', '1,-1']);
    // Every qliphah opened, so nothing is left to target.
    const cells = Object.fromEntries(Object.entries(now.hive.cells).map(([k, c]) => [k, c.kind === 'sealed' ? ({ kind: 'open' } as const) : c]));
    const done = { ...now, hive: { ...now.hive, cells } };
    expect(swarmMove.tend(done, 7_000, last).swarms).toBe(1);
  });

  it('does not swarm at the opening tending, before a whole cycle has run', () => {
    const now = pastVenus([]);
    expect(swarmMove.tend(now, 0, null)).toBe(now);
  });

  it('does not swarm a hive with nothing to swarm for: no jelly to gain, as in a hive just founded', () => {
    const last = pastVenus([]);
    expect(canSwarm(last)).toBe(true);
    expect(swarmMove.tend(last, 0, last)).toBe(last);
  });

  it('holds the Abyss: does not swarm on a stall while Spirit diverts into the Supernals sanctum, and swarms once none does', () => {
    const laid = openToTheAbyss();
    const met = PLAYERS.plain.find((m) => m.id === 'build-meeting')!.tend(laid, 0);
    const target = supernals(met);
    const absorbing = apply(met, { type: 'target', cell: target, at: 0 });
    expect(gt(divertedInto(absorbing, target), 0)).toBe(true);
    expect(swarmMove.tend(absorbing, 0, absorbing)).toBe(absorbing);
    const none = apply(laid, { type: 'target', cell: target, at: 0 });
    expect(swarmMove.tend(none, 0, none).swarms).toBe(none.swarms + 1);
  });

  it('does not swarm when it cannot: ☿ and ♀ not both unsealed', () => {
    const last = { ...pastVenus(['0,1']), unsealed: ['Mercury' as const] };
    expect(canSwarm(last)).toBe(false);
    expect(swarmMove.tend(last, 0, last)).toBe(last);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player’s Queen row buys', (player) => {
  const moves = PLAYERS[player];
  const buyMove = moves.find((m) => m.id === 'buy-queen-cheapest')!;

  it('come right after the swarm and before the sign buys', () => {
    const ids = moves.map((m) => m.id);
    expect(ids.indexOf('buy-queen-cheapest')).toBe(ids.indexOf('swarm-on-stall') + 1);
    expect(ids.indexOf('buy-queen-cheapest')).toBeLessThan(ids.findIndex((id) => id.startsWith('buy-') && id !== 'buy-queen-cheapest'));
  });

  it('buy the cheapest next level first, one at a time through apply, until none is affordable', () => {
    const s: GameState = { ...initialState(), swarms: 1, royalJelly: D(100), queen: { kit: TUNING.queen.kit.cap }, bivouac: true };
    const after = buyMove.tend(s, 0, null);
    expect(after.queen.kit).toBe(TUNING.queen.kit.cap);
    // Whatever is left is below every item's next cost, and each bought level was the cheapest when bought.
    const items = QUEEN_ITEMS.map((q) => q.item);
    for (const item of items) {
      const next = queenCost(after, item);
      if (next) expect(after.royalJelly.lt(next)).toBe(true);
    }
    let replay: GameState = s;
    for (;;) {
      const cheapest = items
        .map((item) => ({ item, cost: queenCost(replay, item) }))
        .filter((c) => c.cost !== null)
        .sort((a, b) => a.cost!.cmp(b.cost!))[0];
      if (!cheapest || replay.royalJelly.lt(cheapest.cost!)) break;
      replay = { ...replay, royalJelly: replay.royalJelly.sub(cheapest.cost!), queen: { ...replay.queen, [cheapest.item]: (replay.queen[cheapest.item] ?? 0) + 1 } };
    }
    expect(after.queen).toEqual(replay.queen);
    expect(after.royalJelly.toNumber()).toBeCloseTo(replay.royalJelly.toNumber());
  });

  it('buy nothing with no jelly', () => {
    const s = initialState();
    expect(buyMove.tend(s, 0, null)).toBe(s);
  });

  it('buy nothing outside the bivouac', () => {
    const s: GameState = reveal({ ...initialState(), swarms: 1, royalJelly: D(100) });
    expect(buyMove.tend(s, 0, null)).toBe(s);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player’s founding', (player) => {
  const moves = PLAYERS[player];
  const foundMove = moves.find((m) => m.id === 'found-the-hive')!;

  it('comes right after the Queen row buys, before anything else is bought', () => {
    const ids = moves.map((m) => m.id);
    expect(ids.indexOf('found-the-hive')).toBe(ids.indexOf('buy-queen-cheapest') + 1);
  });

  it('founds the hive through apply after a swarm, with the Queen levels bought in the bivouac', () => {
    const swarmed = apply({ ...pastVenus(['0,1']), royalJelly: D(1e6) }, { type: 'swarm', at: 0 });
    expect(swarmed.bivouac).toBe(true);
    const bought = moves.find((m) => m.id === 'buy-queen-cheapest')!.tend(swarmed, 0, null);
    const founded = foundMove.tend(bought, 0, null);
    expect(founded.bivouac).toBe(false);
    expect(founded).toEqual(apply(bought, { type: 'found', at: 0 }));
  });

  it('does nothing outside the bivouac', () => {
    const s = pastVenus([]);
    expect(foundMove.tend(s, 0, null)).toBe(s);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player across hives', (player) => {
  /** A run of 20h, with whether each tending's last cycle conquered anything (null at the opening tending) and whether any qliphah is left to target. */
  function played(seed: number) {
    const seen: { conqueredSinceLast: boolean | null; nothingLeft: boolean; mode: string }[] = [];
    const spy: TendingMove = {
      id: 'spy',
      tend: (s, _at, previous) => {
        seen.push({
          conqueredSinceLast: previous ? s.hive.conquered.length !== previous.hive.conquered.length : null,
          nothingLeft: !cellsWithin(HIVE_RADIUS).some((c) => canTarget(s, c)),
          mode: s.session.mode,
        });
        return s;
      },
    };
    const report = runPace({ hours: 20, milestones: [], player: [spy, ...PLAYERS[player]], seed });
    return { report, seen };
  }

  it('swarms only at tendings after a whole cycle that conquered nothing, or with nothing left to target, and plays on in the new hive', () => {
    const { report, seen } = played(1);
    expect(report.state.swarms).toBeGreaterThan(0);
    const swarmTendings = report.tendings.flatMap((t, i) => (t.swarms > (report.tendings[i - 1]?.swarms ?? 0) ? [i] : []));
    expect(swarmTendings.length).toBe(report.state.swarms);
    for (const i of swarmTendings) expect(seen[i]!.conqueredSinceLast === false || seen[i]!.nothingLeft).toBe(true);
    // Every swarm founded its hive in the same tending: no tending is left in the bivouac.
    expect(report.state.bivouac).toBe(false);
    // Every focus session has ended by its tending: a move made in focus would be refused.
    expect(new Set(seen.map((t) => t.mode))).toEqual(new Set(['tending']));
    // Focus sessions keep running in the hive the first swarm founded.
    const firstSwarm = report.state.history.findIndex((e) => e.kind === 'swarm');
    expect(report.state.history.slice(firstSwarm).some(isSession)).toBe(true);
    // The jelly the first swarm paid went on the Queen row.
    expect(Object.values(report.state.queen).some((l) => l > 0)).toBe(true);
  }, budget(60_000));

  // Two 20-hour searching runs: every trial layout with no target now has the hive choose one (spec 16), so this takes longer.
  it('gives identical runs on a seed', () => {
    expect(played(5).report).toEqual(played(5).report);
  }, budget(180_000));
});
