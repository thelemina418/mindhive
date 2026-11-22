import { describe, expect, it } from 'vitest';
import { PLAYERS } from './registry';
import { runPace, type TendingMove } from './run';
import { canSwarm, initialState, isSession, type GameState } from '../engine/engine';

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

  it('does not swarm at the opening tending, before a whole cycle has run', () => {
    const now = pastVenus([]);
    expect(swarmMove.tend(now, 0, null)).toBe(now);
  });

  it('does not swarm a hive with nothing to swarm for: no jelly to gain, as in a hive just founded', () => {
    const last = pastVenus([]);
    expect(canSwarm(last)).toBe(true);
    expect(swarmMove.tend(last, 0, last)).toBe(last);
  });

  it('does not swarm when it cannot: ☿ and ♀ not both unsealed', () => {
    const last = { ...pastVenus(['0,1']), unsealed: ['Mercury' as const] };
    expect(canSwarm(last)).toBe(false);
    expect(swarmMove.tend(last, 0, last)).toBe(last);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player across hives', (player) => {
  /** A run of 20h, with whether each tending's last cycle conquered anything (null at the opening tending). */
  function played(seed: number) {
    const seen: { conqueredSinceLast: boolean | null }[] = [];
    const spy: TendingMove = {
      id: 'spy',
      tend: (s, _at, previous) => {
        seen.push({
          conqueredSinceLast: previous ? s.hive.conquered.length !== previous.hive.conquered.length : null,
        });
        return s;
      },
    };
    const report = runPace({ hours: 20, milestones: [], player: [spy, ...PLAYERS[player]], seed });
    return { report, seen };
  }

  it('swarms only at tendings after a whole cycle that conquered nothing, and plays on in the new hive', () => {
    const { report, seen } = played(1);
    expect(report.state.swarms).toBeGreaterThan(0);
    const swarmTendings = report.tendings.flatMap((t, i) => (t.swarms > (report.tendings[i - 1]?.swarms ?? 0) ? [i] : []));
    expect(swarmTendings.length).toBe(report.state.swarms);
    for (const i of swarmTendings) expect(seen[i]!.conqueredSinceLast).toBe(false);
    // Flow sessions keep running in the hive the first swarm founded.
    const firstSwarm = report.state.history.findIndex((e) => e.kind === 'swarm');
    expect(report.state.history.slice(firstSwarm).some(isSession)).toBe(true);
  }, 60_000);

  it('gives identical runs on a seed', () => {
    expect(played(5).report).toEqual(played(5).report);
  }, 60_000);
});
