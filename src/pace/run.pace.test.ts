import { describe, expect, it } from 'vitest';
import { nextBetter } from './farming';
import { formatReport } from './format';
import { gapHours, longestOptionGap, MAX_OPTION_GAP_HOURS, neverUsed } from './planets';
import { CLIMBED, LADDER_HOURS, runPace } from './run';
import { burst, fallMissed, fewLevels, into, missed } from './targets';

describe('the plain player on the ladder', () => {
  const began = performance.now();
  const report = runPace(LADDER_HOURS);
  // The whole report in the log, so a pace run in CI shows the ladder (spec 06 to spec 08, Pace runner); the imported start is `imported.pace.test.ts`'s, run beside it.
  console.log(formatReport(report, 0).join('\n'));
  console.log(`Seed 0 to ${report.credited.toFixed(1)}h credited took ${((performance.now() - began) / 60_000).toFixed(1)} minutes`);
  const lilith = report.attempts[0]!;

  it('plays 50-minute sessions on its seven habits in turn, each followed by its breather, and never changes the game in tending', () => {
    expect(report.state.habits.map((h) => h.planet)).toEqual(['Sun', 'Saturn', 'Jupiter', 'Mars', 'Venus', 'Mercury', 'Moon']);
    expect(report.sessions).toBeGreaterThan(4);
    expect(report.tendingChanged).toBe(false);
  });

  it('plays out the session Lilith fell in and climbs to Gamaliel', () => {
    expect(report.attempts.map((a) => a.shell).slice(0, 2)).toEqual(['lilith', 'gamaliel']);
    expect(lilith.bounty).toBe(10);
    expect(lilith.tribute).toBeGreaterThan(0);
    expect(report.attempts[1]!.powers).toEqual(['fecund']);
  });

  // Pins of Lilith's attempt, re-recorded by #280 from `npm run pace -- --seed 0` with the planets' blessings and options in place (spec 07).
  it('takes its first ground at 1:28, deploys at 4:02, takes its first deposit at 7:30, first stalls at 2:17:00 and fells Lilith at 2:44:01, credited', () => {
    expect(report.reached.filter((m) => m.attempt === 0).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-ground', 88],
      ['first-deployment', 242],
      ['first-deposit', 450],
      ['first-stall', 8220],
      ['lilith-falls', 9841],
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

  // Pins of the climb, re-recorded by #291 from `npm run pace -- --seed 0` (CI's pace run prints it) on spec 08's re-derived grids; through Gha'agsheblah as #280 recorded them.
  it('fells each shell at its pinned credited time, through Shell 11 at 252:46:28', () => {
    expect(report.reached.filter((m) => m.id.endsWith('-falls')).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['lilith-falls', 9841],
      ['gamaliel-falls', 25250],
      ['samael-falls', 45632],
      ['aarab-zaraq-falls', 75391],
      ['thagirion-falls', 108046],
      ['golachab-falls', 152476],
      ['ghagsheblah-falls', 199876],
      ['choronzon-falls', 387255],
      ['satariel-falls', 462000],
      ['ghagiel-falls', 564309],
      ['thaumiel-falls', 708097],
      ['shell-11-falls', 909988],
    ]);
    expect(report.sessions).toBe(303);
  });

  it('buys its Queen powers cheapest first in each bivouac', () => {
    expect(report.attempts.map((a) => a.powers)).toEqual([
      [],
      ['fecund'],
      ['viaticum', 'fecund'],
      ['quickening', 'viaticum'],
      ['fecund', 'temenos', 'quickening'],
      ['viaticum', 'fecund'],
      ['quickening', 'viaticum', 'fecund'],
      ['quickening', 'viaticum', 'fecund'],
      ['quickening', 'viaticum', 'fecund', 'quickening', 'viaticum'],
      ['fecund'],
      ['quickening', 'viaticum'],
      ['fecund', 'quickening'],
    ]);
  });

  // The ladder's targets (spec 06 and spec 08, Pace targets), on #291's tables.
  it('fells every shell through Shell 11 within its band', () => {
    expect(CLIMBED.filter((s) => fallMissed(report, s.id)).map((s) => s.name)).toEqual([]);
  });

  it('meets every per-attempt target: first ground under 10 minutes, first deployment and deposit in the first session, most tendings affording at most two levels', () => {
    for (const [i, a] of report.attempts.entries()) {
      expect(into(report, i, 'first-ground')! * 60).toBeLessThan(10);
      expect(into(report, i, 'first-deposit')! * 60).toBeLessThan(50);
      expect(into(report, i, 'first-deployment')! * 60).toBeLessThan(50);
      const { few, of } = fewLevels(a);
      expect(few).toBeGreaterThanOrEqual(of * 0.75);
    }
  });

  // #291's recorded misses (`docs/build-log.md`, #291): flat stretches over 3 hours on Thaumiel and Shell 11, and flicker from Choronzon on, the judge rule's (#269), not the tables'.
  it('keeps every flat stretch under 3 hours but Thaumiel’s and Shell 11’s', () => {
    expect(report.attempts.map((a) => a.longest > 3)).toEqual([false, false, false, false, false, false, false, false, false, false, true, true]);
  });

  it('flickers on no shell below Choronzon, and on each from her on as recorded', () => {
    expect(report.attempts.map((a) => a.flicker.length)).toEqual([0, 0, 0, 0, 0, 0, 0, 8, 3, 8, 13, 31]);
  });

  it('finds taking the next shell better than farming the last on every rung', () => {
    expect(report.farming).toHaveLength(CLIMBED.length - 2);
    expect(report.farming.filter((r) => !nextBetter(r))).toEqual([]);
  });

  it('buys every Queen power at least once', () => {
    expect(Object.entries(report.state.queen).filter(([, level]) => level === 0)).toEqual([]);
  });

  it('misses nothing but the recorded flat stretches and flicker', () => {
    expect(missed(report)).toEqual([
      'Choronzon: 8 cells taken and lost back within 10 credited minutes',
      'Satariel: 3 cells taken and lost back within 10 credited minutes',
      'Ghagiel: 8 cells taken and lost back within 10 credited minutes',
      'Thaumiel: a flat stretch of 3.7h, over 3h',
      'Thaumiel: 13 cells taken and lost back within 10 credited minutes',
      'Shell 11: a flat stretch of 3.2h, over 3h',
      'Shell 11: 31 cells taken and lost back within 10 credited minutes',
    ]);
  });

  // The planets' targets (spec 07, Pace targets and Pace runner).
  it('grants every option in the table, a new one within 15 credited hours of the last through Gha’agsheblah’s fall', () => {
    expect(report.options.length).toBeGreaterThan(0);
    expect(gapHours(longestOptionGap(report))).toBeLessThanOrEqual(MAX_OPTION_GAP_HOURS);
  });

  it('uses each kind and the caste it is granted', () => {
    expect(neverUsed(report)).toEqual([]);
  });

  it('reads every blessing at each shell’s fall', () => {
    expect(report.fell.map((f) => f.shell)).toEqual(CLIMBED.map((s) => s.id));
  });

  // Spec 08's targets: the burst, and the achievements held, each when (reported).
  it('fells each supernal shell under the 1.35× trend from Gha’agsheblah’s own time', () => {
    expect(burst(report).filter((b) => b.missed).map((b) => b.shell)).toEqual([]);
  });

  it('ends at Shell 11’s fall, holding Transitus and Corona from Choronzon’s and Thaumiel’s', () => {
    expect(report.reached.at(-1)?.id).toBe('shell-11-falls');
    expect(report.achievements.map((a) => a.id)).toEqual(expect.arrayContaining(['transitus', 'corona']));
  });
});
