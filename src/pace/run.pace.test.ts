import { describe, expect, it } from 'vitest';
import { runPace } from './run';
import { busiestHourAfterFirst, missed } from './targets';

describe('the plain player', () => {
  const report = runPace(40);

  it('plays 50-minute sessions on its ☉ and ☽ habits in turn, each followed by its breather, to the hours asked', () => {
    expect(report.state.habits.map((h) => h.planet)).toEqual(['Sun', 'Moon']);
    expect(report.sessions).toBe(48);
    expect(report.breathers).toBe(48);
    expect(report.credited).toBeCloseTo(40);
  });

  it('never changes the game in tending, nor in an hour of tending passed through `advance`', () => {
    expect(report.tendingChanged).toBe(false);
  });

  it('meets the chunks’ targets: first ground under 10 credited minutes, first deployment and first deposit in the first session, at most 5 changes of hands an hour after the first, honey per second never 0', () => {
    expect(report.reached.find((m) => m.id === 'first-ground')!.hours * 60).toBeLessThan(10);
    expect(report.reached.find((m) => m.id === 'first-deployment')!.hours * 60).toBeLessThan(50);
    expect(report.reached.find((m) => m.id === 'first-deposit')!.hours * 60).toBeLessThan(50);
    expect(busiestHourAfterFirst(report)).toBeLessThanOrEqual(5);
    expect(report.honeyZero).toBe(false);
    expect(missed(report)).toEqual([]);
  });

  // Pins, re-recorded by #251 from `npm run pace -- --hours 40` (seed 0).
  it('takes its first ground at 4:57, deploys at 5:10, takes its first deposit at 31:29 and first stalls at 42:00, credited', () => {
    expect(report.reached.map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-ground', 297],
      ['first-deployment', 310],
      ['first-deposit', 1889],
      ['first-stall', 2520],
    ]);
  });

  it('changes hands a cell or two at a time, where the fort lets the soldiers hold, stalled between', () => {
    expect(report.changes).toEqual([7, 2, 1, 0, 0, 2, 0, 1, 3, 0, 1, 3, 3, 2, 1, 1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 1, 2, 0, 0, 2, 0, 0, 0, 0]);
  });

  it('holds ground in steps from the Heart’s four cells', () => {
    expect(report.ground).toEqual([
      4, 11, 13, 14, 14, 14, 16, 16, 17, 20, 20, 21, 24, 27, 29, 30, 31, 31, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 34, 36, 37, 38, 40, 40, 40, 42, 42, 42, 42, 42,
    ]);
  });

  it('moves its fort, after the first hour, in the tendings where the front moved (spec 04, Guardrails)', () => {
    expect(report.fortMoves).toEqual([0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0]);
  });

  // Spec 05 (#257): every deployment, deposit taken and new depth reached counts toward a flat stretch. Recorded from `npm run pace -- --hours 40` (seed 0) before the plain player buys strength (#258).
  it('reaches ground events between flat stretches longer than 3 hours, buying nothing', () => {
    expect(report.gaps.map((g) => [g.from.label, Math.round(g.from.hours * 3600), g.to.label, Math.round(g.to.hours * 3600)])).toEqual([
      ['Depth 3 reached', 5513, 'Deposit taken', 29933],
      ['Deposit taken', 49187, 'Deposit taken', 63000],
      ['Deposit taken', 63000, 'Depth 5 reached', 101250],
      ['Deposit taken', 109525, 'end of run', 144000],
    ]);
  });
});
