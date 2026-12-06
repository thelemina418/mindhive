import { describe, expect, it } from 'vitest';
import { runPace } from './run';

describe('the plain player', () => {
  const report = runPace(40);

  it('plays 50-minute sessions, each followed by its breather, to the hours asked', () => {
    expect(report.sessions).toBe(48);
    expect(report.breathers).toBe(48);
    expect(report.credited).toBeCloseTo(40);
  });

  it('never changes the game in tending', () => {
    expect(report.tendingChanged).toBe(false);
  });

  it('reaches nothing yet, so the whole run, one attempt, is one flat stretch', () => {
    expect(report.reached).toEqual([]);
    expect(report.gaps).toEqual([{ from: { label: 'start', hours: 0 }, to: { label: 'end of run', hours: report.credited } }]);
  });
});
