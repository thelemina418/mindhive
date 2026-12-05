import { describe, expect, it } from 'vitest';
import { runPace, type Milestone, type TendingMove } from './run';
import { gte, D } from '../engine/num';
import { MILESTONES, PLAYERS } from './registry';

import { formatReport } from './format';
import { aside } from '../engine/target.test-helper';
import { FIRST_SEED, generateHive, isBreather } from '../engine/engine';
import { all, habit, unsealed } from '../engine/scenario.test-helper';
import { budget } from '../test-budget';

/**
 * The baseline placement alone, without buying, its target set aside on a
 * qliphah no glyph diverts into (the hive would otherwise choose one and
 * conquer), so the opening hive keeps its cells and rates.
 */
const untargeted: TendingMove[] = [...PLAYERS.plain.filter((s) => s.id === 'place-on-joined-cells'), { id: 'aside', tend: aside }];

describe('runPace', () => {
  it('plays the hive of the seed given, the first seed by default, the same way each time', () => {
    expect(runPace({ hours: 1, milestones: [], player: PLAYERS.plain }).state.seed).toBe(FIRST_SEED);
    const a = runPace({ hours: 2, milestones: [], player: untargeted, seed: 42 });
    expect(a.state.seed).toBe(42);
    expect(a.state.hive.cells).toEqual(generateHive(42, 0).cells);
    expect(runPace({ hours: 2, milestones: [], player: untargeted, seed: 42 }).state).toEqual(a.state);
    const b = runPace({ hours: 6, milestones: [], player: PLAYERS.plain, seed: 42 });
    expect(b.state.hive.conquered.length).toBeGreaterThan(0);
    expect(runPace({ hours: 6, milestones: [], player: PLAYERS.plain, seed: 42 }).state).toEqual(b.state);
  });

  it('tends once before the first session, then once per cycle, after a 50-minute focus session and a breather, which credits no time', () => {
    const seen: { credited: number; mode: string }[] = [];
    const spy: TendingMove = { id: 'spy', tend: (s) => (seen.push({ credited: s.credited, mode: s.session.mode }), s) };
    runPace({ hours: 3, milestones: [], player: [spy] });
    expect(seen).toEqual([
      { credited: 0, mode: 'tending' },
      { credited: 3000, mode: 'tending' },
      { credited: 6000, mode: 'tending' },
      { credited: 9000, mode: 'tending' },
      { credited: 12000, mode: 'tending' },
    ]);
  });

  it('stops at the end of the first cycle where `until` holds, before the hours given (#63)', () => {
    const report = runPace({ hours: 10, milestones: [], player: untargeted, until: (s) => s.credited >= 2 * 3000 });
    expect(report.endHours).toBe(100 / 60);
    expect(report.cycles).toBe(2);
    // A condition that never holds changes nothing: a 1h run still plays its two cycles to 100 minutes.
    expect(runPace({ hours: 1, milestones: [], player: untargeted, until: () => false }).endHours).toBe(100 / 60);
  });

  it('records a registered milestone once, at the credited hours it was first reached', () => {
    const honey: Milestone = { id: 'h', label: '6000 honey', target: '—', reached: (s) => gte(s.honey, D(6000)) };
    const report = runPace({ hours: 4, milestones: [honey], player: untargeted });
    // Tending before the first session lays out Sol on B and Luna on A. The
    // first cycle makes 3024 in focus, then 1728 + 2430 in its breather, so
    // 6000 is first seen at the end of it, with 50 minutes of focus credited.
    expect(report.reached).toEqual([{ id: 'h', label: '6000 honey', target: '—', hours: 50 / 60 }]);
  });

  it('grows honey and Tide at the opening layout’s computed rates once the allowance is placed', () => {
    const report = runPace({ hours: 3, milestones: [], player: untargeted });
    // Sol on B, Luna on A (02-hive.md, rebased for drain in spec 04): 1.008
    // honey/s and 0.54 Tide/s in focus (50 min: 3024 honey, 1620 Tide); 1.44
    // honey/s at ×2 in a breather (10 min: 1728 honey), and the breather
    // releases the 1620 Tide through Samekh (☉ beside ☽) at ×1.5: 2430 honey,
    // leaving no Tide. Three hours take four cycles of 50 credited minutes,
    // each on that layout, laid out before the first session. ☉'s second
    // glyph, from level 1, has no free cell in the opening hive.
    // Sessions run ☉, ☽, ☉, ☽ (ADR 0013): each session's 50 minutes join its
    // habit's planet's Dignity as it ends, and the one route passes both Sol
    // and Luna, so it takes each planet's factor once: ×1.0875
    // (1 + 0.1 × log₂(1 + 5/6)) for 50 minutes, ×1.1415 (1 + 0.1 × log₂(1 + 10/6))
    // for 100. Sessions 1–4 take 1, d1, d1², d1·d2; breathers 1–4 d1, d1², d1·d2, d2².
    // The Tide rises from Sol's qi before Luna, so it and its release take ☉'s
    // factor alone, as it stood in the session: 1, d1, d1, d2.
    const [d1, d2] = [1.087447, 1.141504];
    const honey = 3024 * (1 + d1 + d1 * d1 + d1 * d2) + 1728 * (d1 + d1 * d1 + d1 * d2 + d2 * d2) + 2430 * (1 + d1 + d1 + d2);
    expect(report.state.honey.toNumber() / honey).toBeCloseTo(1, 6);
    expect(report.state.tide.toNumber()).toBeCloseTo(0);
  });

  it('records a counted milestone once for each new count from its first, each with its hive, as a recurring record', () => {
    // Placed glyphs counted from 2: the opening tending places two, then nothing (no targeting or buying).
    const placed: Milestone = {
      id: 'placed',
      label: 'Placed',
      target: '—',
      reached: () => false,
      counted: { from: 1, count: (s) => Object.keys(s.hive.contents).length },
    };
    const report = runPace({ hours: 2, milestones: [placed], player: untargeted });
    expect(report.reached).toEqual([
      { id: 'placed-1', label: 'Placed 1', target: '—', hours: 0, hive: 1, recurs: true },
      { id: 'placed-2', label: 'Placed 2', target: '—', hours: 0, hive: 1, recurs: true },
    ]);
    expect(report.unreached).toEqual([]);
    const never = runPace({ hours: 1, milestones: [{ ...placed, counted: { from: 3, count: placed.counted!.count } }], player: untargeted });
    expect(never.unreached).toEqual([{ id: 'placed-3', label: 'Placed 3', target: '—' }]);
  });

  it('lists registered milestones the run never reached, with their targets', () => {
    const never: Milestone = { id: 'n', label: 'First swarm', target: '8–10h', reached: () => false };
    const report = runPace({ hours: 2, milestones: [never], player: [] });
    expect(report.unreached).toEqual([{ id: 'n', label: 'First swarm', target: '8–10h' }]);
    expect(report.reached).toEqual([]);
  });

  it('flags the stretch with no new milestone up to the end of the span', () => {
    const report = runPace({ hours: 5, milestones: [], player: [] });
    expect(report.endHours).toBe(5);
    expect(report.gaps).toEqual([{ from: { label: 'start', hours: 0 }, to: { label: 'end of run', hours: 5 } }]);
  });

  it('works its ☉ habit and its ☽ habit in turn, starting with ☉ (ADR 0013); ☉ levels from all of them, and its habit builds ☉ Dignity', () => {
    const report = runPace({ hours: 3, milestones: [], player: [] });
    // Four 50-minute sessions: ☉, ☽, ☉, ☽. A ☉ session has no Hour, so it levels ☉ alone.
    expect(report.state.habits.map((h) => h.planet)).toEqual(['Moon', 'Sun']);
    expect(report.state.history.filter((e) => e.kind === 'session').map((e) => e.habit)).toEqual(['h2', 'h1', 'h2', 'h1']);
    expect(report.state.planetTime).toEqual({ Sun: 12000, Moon: 6000 });
    expect(report.state.dignity).toEqual({ Sun: 6000, Moon: 6000 });
  });

  it('works only its first habit with focus `one` (spec 14’s searching rule), even once a tending move attunes another', () => {
    // ☿ unsealed as if its sanctum were conquered, so a second habit can be attuned to it.
    const attuneMercury: TendingMove = {
      id: 'mercury',
      tend: (s, at) => (s.habits.length > 1 ? s : all(unsealed('Mercury'), habit('Letters', 'Mercury', at))(s)),
    };
    const report = runPace({ hours: 3, milestones: [], player: [attuneMercury], rotation: 'one' });
    expect(report.state.habits.map((h) => h.planet)).toEqual(['Moon', 'Mercury']);
    expect(report.state.history.filter((e) => e.kind === 'session').map((e) => e.habit)).toEqual(['h1', 'h1', 'h1', 'h1']);
    expect(report.state.planetTime).toEqual({ Sun: 12000, Moon: 12000 });
  });

  it('takes each breather the session banked and lets it run to its engine-computed end', () => {
    const report = runPace({ hours: 3, milestones: [], player: PLAYERS.plain });
    // A 50-minute session banks a 10-minute breather; the opening hive has no Resh.
    const breathers = report.state.history.filter(isBreather);
    expect(breathers.map((b) => b.seconds)).toEqual([600, 600, 600, 600]);
    expect(report.state.breather).toBeNull();
  });

  it('records each tending for the report’s checks, from the states before and after the player tended', () => {
    const report = runPace({ hours: 3, milestones: [], player: PLAYERS.plain });
    // Tending before session 1 and after each of four, sessions no habit, ☽, no habit, ☽.
    // Opening: A and B open, ☉ 1 and ☽ 1. ☽'s levels come at 0.5h and 1.5h on
    // it, ☉'s at 0.5h and 2h of all focus, each one more glyph. (0,1) falls in session 1; then the ☿
    // sanctum beside it is the target, and nothing else falls by 3h.
    expect(report.tendings.map((t) => [t.hours, t.openCells, t.glyphAllowance])).toEqual([
      [0, 2, 2],
      [50 / 60, 3, 3],
      [100 / 60, 3, 4],
      [150 / 60, 3, 5],
      [200 / 60, 3, 6],
    ]);
    expect(report.tendings[0]!.levelsBought).toBe(0);
    expect(report.tendings[1]!.levelsBought).toBeGreaterThan(0);
  });

  it('records a milestone marked inHive with the hive it fell in, counting the first hive as 1', () => {
    const swarmed: Milestone = { id: 'swarmed', label: 'Swarmed', target: '—', inHive: true, reached: (s) => s.swarms > 0 };
    const plain: Milestone = { id: 'focused', label: 'Focused', target: '—', reached: (s) => s.credited > 0 };
    const report = runPace({ hours: 12, milestones: [swarmed, plain], player: PLAYERS.plain, seed: 42 });
    expect(report.reached.find((m) => m.id === 'swarmed')).toMatchObject({ hive: 2 });
    expect(report.reached.find((m) => m.id === 'focused')).not.toHaveProperty('hive');
    // Seed 42's plain player swarms at 9.2h (#186's re-derived tables; 10.0h from #133, 9.2h from #125).
    expect(formatReport(report).join('\n')).toContain('Swarmed · 9.2h · hive 2 · target —');
  }, budget(30_000));

  it('records a recurring milestone once in each hive it is reached in, with its hive', () => {
    // Seed 42's plain player swarms at 9.2h (#186; 10.0h from #133, 9.2h from #125, 8.3h before); a cell conquered is reached in both hives.
    const conquered: Milestone = { id: 'c', label: 'Conquered', target: '—', recurs: true, reached: (s) => s.hive.conquered.length > 0 };
    const report = runPace({ hours: 12, milestones: [conquered], player: PLAYERS.plain, seed: 42 });
    const records = report.reached.filter((m) => m.id === 'c');
    expect(records.map((m) => m.hive)).toEqual([1, 2]);
    expect(records[0]!.hours).toBeLessThan(10);
    expect(records[1]!.hours).toBeGreaterThanOrEqual(10);
    expect(report.unreached).toEqual([]);
  }, budget(30_000));

  it('lists a recurring milestone never reached in any hive as unreached', () => {
    const never: Milestone = { id: 'n', label: 'Never', target: '—', recurs: true, reached: () => false };
    expect(runPace({ hours: 1, milestones: [never], player: [] }).unreached).toEqual([{ id: 'n', label: 'Never', target: '—' }]);
  });

  it.each(['plain', 'searching'] as const)('gives identical reports on two runs of the %s player on a seed', (player) => {
    const run = () => runPace({ hours: 15, milestones: MILESTONES, player: PLAYERS[player], seed: 42 });
    expect(formatReport(run())).toEqual(formatReport(run()));
    expect(run()).toEqual(run());
  }, budget(120_000));
});
