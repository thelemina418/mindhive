import { describe, expect, it } from 'vitest';
import { runPace } from './run';
import { busiestHourAfterFirst, fewLevels, LILITH_FALLS_HOURS, missed } from './targets';

describe('the plain player', () => {
  const report = runPace(40);
  const fall = () => report.reached.find((m) => m.id === 'lilith-falls')!;

  it('plays 50-minute sessions on its ☉ and ☽ habits in turn, each followed by its breather, until Lilith falls', () => {
    expect(report.state.habits.map((h) => h.planet)).toEqual(['Sun', 'Moon']);
    expect(report.sessions).toBe(3);
    expect(report.breathers).toBe(3);
    expect(report.credited).toBe(fall().hours);
  });

  it('never changes the game in tending, nor in an hour of tending passed through `advance`', () => {
    expect(report.tendingChanged).toBe(false);
  });

  it('meets the chunks’ targets: first ground under 10 credited minutes, first deployment and first deposit in the first session, Lilith’s fall at about 3 credited hours, honey per second never 0, no flat stretch over 3 hours, most tendings affording at most two levels', () => {
    expect(report.reached.find((m) => m.id === 'first-ground')!.hours * 60).toBeLessThan(10);
    expect(report.reached.find((m) => m.id === 'first-deployment')!.hours * 60).toBeLessThan(50);
    expect(report.reached.find((m) => m.id === 'first-deposit')!.hours * 60).toBeLessThan(50);
    expect(fall().hours).toBeGreaterThanOrEqual(LILITH_FALLS_HOURS.from);
    expect(fall().hours).toBeLessThanOrEqual(LILITH_FALLS_HOURS.to);
    expect(report.honeyZero).toBe(false);
    expect(report.gaps).toEqual([]);
    expect(fewLevels(report)).toEqual({ few: 3, of: 3 });
  });

  // #258's recorded miss, for the author: the plain player's wide push takes most of Lilith's map on the way to her heart, many cells an hour.
  it('misses only the changes-of-hands target, at 42 in its second hour', () => {
    expect(busiestHourAfterFirst(report)).toBe(42);
    expect(missed(report)).toEqual(['ground changed hands 42 times in a credited hour after the first, over 5']);
  });

  // Pins, re-recorded by #258 from `npm run pace -- --hours 40` (seed 0).
  it('takes its first ground at 1:28, deploys at 4:02, takes its first deposit at 7:30, first stalls at 2:17:00 and fells Lilith at 2:44:11, credited', () => {
    expect(report.reached.map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-ground', 88],
      ['first-deployment', 242],
      ['first-deposit', 450],
      ['first-stall', 8220],
      ['lilith-falls', 9851],
    ]);
  });

  it('changes hands many cells an hour on its way to Lilith’s heart', () => {
    expect(report.changes).toEqual([47, 42, 18]);
  });

  it('holds ground in steps from the Heart’s four cells', () => {
    expect(report.ground).toEqual([4, 51, 93]);
  });

  it('moves its fort, after the first hour, in the tendings where the front moved (spec 04, Guardrails)', () => {
    expect(report.fortMoves).toEqual([1, 1, 1]);
  });

  it('could afford one or two levels a tending, and buys stingers and a brood level (spec 05, Pace runner)', () => {
    expect(report.afford).toEqual([1, 2, 2]);
    expect(report.buys).toEqual([['stingers'], ['stingers', 'brood'], ['stingers']]);
    expect(report.fallbacks).toBe(0);
  });
});
