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

  it('meets the chunk’s targets: first ground under 10 credited minutes, at most 5 changes of hands an hour after the first, honey per second never 0', () => {
    expect(report.reached.find((m) => m.id === 'first-ground')!.hours * 60).toBeLessThan(10);
    expect(busiestHourAfterFirst(report)).toBeLessThanOrEqual(5);
    expect(report.honeyZero).toBe(false);
    expect(missed(report)).toEqual([]);
  });

  // Pins, re-recorded by #242 from `npm run pace -- --hours 40` (seed 0); nothing moved since #231.
  it('takes its first ground at 4:57 and first stalls at 42:00, credited', () => {
    expect(report.reached.map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-ground', 297],
      ['first-stall', 2520],
    ]);
  });

  it('changes hands in waves, a deeper layer of the shell each, stalled between', () => {
    expect(report.changes).toEqual([7, 2, 4, 3, 0, 0, 0, 0, 0, 0, 3, 2, 4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 3, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('holds ground in steps, a layer of the shell each, from the Heart’s four cells', () => {
    expect(report.ground).toEqual([
      4, 11, 13, 17, 20, 20, 20, 20, 20, 20, 20, 23, 25, 29, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 34, 36, 37, 40, 42, 42, 42, 42, 42, 42, 42, 42, 42,
    ]);
  });

  it('reaches nothing after the first stall, so the rest of the run is one flat stretch (the pacing law waits for later chunks)', () => {
    expect(report.gaps).toEqual([{ from: { label: 'The front first stalls', hours: 0.7 }, to: { label: 'end of run', hours: report.credited } }]);
  });
});
