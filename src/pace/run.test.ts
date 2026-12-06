import { describe, expect, it } from 'vitest';
import { acted, focusing, hiddenAt } from '../engine/cadence.test-helper';
import { advanceTo, isSession } from '../engine/engine';
import { backToTending, runPace } from './run';

const MIN = 60 * 1000;

describe('the plain player plays the cadence (spec 03, Pace runner)', () => {
  const report = runPace(2.5);

  it('makes its ☉ and ☽ habits and works them in turn, starting with ☉', () => {
    expect(report.state.habits.map((h) => [h.name, h.planet])).toEqual([
      ['Writing', 'Sun'],
      ['Reading', 'Moon'],
    ]);
    expect(report.state.history.filter(isSession).map((e) => e.habit)).toEqual(['h1', 'h2', 'h1']);
  });

  it('reports the ground held at each whole credited hour, from the Heart’s four cells at 0', () => {
    expect(report.ground).toHaveLength(3);
    expect(report.ground[0]).toBe(4);
    // Ground is taken in the first hour (first ground at 4:57), so the hive holds more by 1:00:00.
    expect(report.ground[1]).toBeGreaterThan(4);
  });
});

describe('the plain player’s way back to tending', () => {
  it('answers an owed honesty report Working, then closes the return report with Tend', () => {
    const owed = acted(advanceTo(hiddenAt(focusing(25), MIN), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });
    const s = backToTending(owed, 40 * MIN);
    expect(s.honesty).toBeNull();
    expect(s.report).toBeNull();
    expect(s.credited).toBe(2400);
  });

  it('closes the return report with Tend when no honesty report is owed', () => {
    const ended = acted(advanceTo(focusing(25), 25 * MIN), { type: 'endFocus', at: 25 * MIN });
    const s = backToTending(ended, 25 * MIN);
    expect(s.report).toBeNull();
    expect(s.credited).toBe(1500);
  });
});
