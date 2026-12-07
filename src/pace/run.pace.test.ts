import { describe, expect, it } from 'vitest';
import { SHELLS } from '../engine/engine';
import { nextBetter } from './farming';
import { formatReport } from './format';
import { LADDER_HOURS, runPace } from './run';
import { fallMissed, fewLevels, into, missed } from './targets';

describe('the plain player on the ladder', () => {
  const report = runPace(LADDER_HOURS);
  // The whole report in the log, so a pace run in CI shows the ladder (spec 06, Pace runner).
  console.log(formatReport(report, 0).join('\n'));
  const lilith = report.attempts[0]!;

  it('plays 50-minute sessions on its ☉ and ☽ habits in turn, each followed by its breather, and never changes the game in tending', () => {
    expect(report.state.habits.map((h) => h.planet)).toEqual(['Sun', 'Moon']);
    expect(report.sessions).toBeGreaterThan(4);
    expect(report.tendingChanged).toBe(false);
  });

  it('plays out the session Lilith fell in and climbs to Gamaliel', () => {
    expect(report.attempts.map((a) => a.shell).slice(0, 2)).toEqual(['lilith', 'gamaliel']);
    expect(lilith.bounty).toBe(10);
    expect(lilith.tribute).toBeGreaterThan(0);
    expect(report.attempts[1]!.powers).toEqual(['fecund']);
  });

  // Pins of Lilith's attempt, re-recorded by #258 from `npm run pace -- --hours 40` (seed 0): the ladder leaves her attempt as it was.
  it('takes its first ground at 1:28, deploys at 4:02, takes its first deposit at 7:30, first stalls at 2:17:00 and fells Lilith at 2:44:11, credited', () => {
    expect(report.reached.filter((m) => m.attempt === 0).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-ground', 88],
      ['first-deployment', 242],
      ['first-deposit', 450],
      ['first-stall', 8220],
      ['lilith-falls', 9851],
    ]);
  });

  it('changes hands many cells an hour on its way to Lilith’s heart, holds ground in steps, and moves its fort', () => {
    expect(report.changes.slice(0, 3)).toEqual([47, 42, 18]);
    expect(report.ground.slice(0, 3)).toEqual([4, 51, 93]);
    expect(report.fortMoves.slice(0, 3)).toEqual([1, 1, 1]);
  });

  it('could afford one or two levels a tending on Lilith, and buys stingers and a brood level (spec 05, Pace runner)', () => {
    expect(lilith.afford).toEqual([1, 2, 2]);
    expect(report.buys.slice(0, 3)).toEqual([['stingers'], ['stingers', 'brood'], ['stingers']]);
  });

  // The ladder's targets (spec 06, Pace targets). Today's tables for shells 2–7 are spec 06's starting values: #269 re-derives them, and until then these miss.
  it('fells every shell through Gha’agsheblah within its band', () => {
    expect(SHELLS.filter((s) => fallMissed(report, s.id)).map((s) => s.name)).toEqual([]);
  });

  it('meets every per-attempt target: first ground under 10 minutes, first deployment and deposit in the first session, no flat stretch over 3 hours, most tendings affording at most two levels, no flicker', () => {
    for (const [i, a] of report.attempts.entries()) {
      expect(into(report, i, 'first-ground')! * 60).toBeLessThan(10);
      expect(into(report, i, 'first-deployment')! * 60).toBeLessThan(50);
      expect(into(report, i, 'first-deposit')! * 60).toBeLessThan(50);
      expect(a.longest).toBeLessThanOrEqual(3);
      const { few, of } = fewLevels(a);
      expect(few).toBeGreaterThanOrEqual(of * 0.75);
      expect(a.flicker).toEqual([]);
    }
  });

  it('finds taking the next shell better than farming the last on every rung', () => {
    expect(report.farming).toHaveLength(SHELLS.length - 2);
    expect(report.farming.filter((r) => !nextBetter(r))).toEqual([]);
  });

  it('buys every Queen power at least once', () => {
    expect(Object.entries(report.state.queen).filter(([, level]) => level === 0)).toEqual([]);
  });

  it('misses nothing', () => {
    expect(missed(report)).toEqual([]);
  });
});
