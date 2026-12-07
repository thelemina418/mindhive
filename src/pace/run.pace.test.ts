import { describe, expect, it } from 'vitest';
import { SHELLS } from '../engine/engine';
import { nextBetter } from './farming';
import { formatReport } from './format';
import { runImported } from './imported';
import { gapHours, longestOptionGap, MAX_OPTION_GAP_HOURS, neverUsed } from './planets';
import { LADDER_HOURS, runPace } from './run';
import { fallMissed, fewLevels, into, missed } from './targets';
import { importBuilt } from '../save/built-import';
import { BUILT_V30 } from '../save/store.test-helper';

describe('the plain player on the ladder', () => {
  const report = runPace(LADDER_HOURS);
  const imported = runImported(LADDER_HOURS, importBuilt(JSON.parse(BUILT_V30)).planetTime, 0);
  // The whole report in the log, so a pace run in CI shows the ladder and the imported start (spec 06 and spec 07, Pace runner).
  console.log(formatReport(report, 0, imported).join('\n'));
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

  // Pins of the climb, recorded by #269 from `npm run pace -- --seed 0` on its re-derived tables (`ladder` and spec 06's jelly tables).
  it('fells each shell at its pinned credited time, through Gha’agsheblah at 65:36:17', () => {
    expect(report.reached.filter((m) => m.id.endsWith('-falls')).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['lilith-falls', 9851],
      ['gamaliel-falls', 27525],
      ['samael-falls', 48000],
      ['aarab-zaraq-falls', 78609],
      ['thagirion-falls', 119438],
      ['golachab-falls', 171386],
      ['ghagsheblah-falls', 236177],
    ]);
    expect(report.sessions).toBe(78);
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
    ]);
  });

  // The ladder's targets (spec 06, Pace targets), on #269's tables.
  it('fells every shell through Gha’agsheblah within its band', () => {
    expect(SHELLS.filter((s) => fallMissed(report, s.id)).map((s) => s.name)).toEqual([]);
  });

  it('meets every per-attempt target: first ground under 10 minutes, first deployment and deposit in the first session, no flat stretch over 3 hours, most tendings affording at most two levels', () => {
    for (const [i, a] of report.attempts.entries()) {
      expect(into(report, i, 'first-ground')! * 60).toBeLessThan(10);
      expect(into(report, i, 'first-deployment')! * 60).toBeLessThan(50);
      expect(into(report, i, 'first-deposit')! * 60).toBeLessThan(50);
      expect(a.longest).toBeLessThanOrEqual(3);
      const { few, of } = fewLevels(a);
      expect(few).toBeGreaterThanOrEqual(of * 0.75);
    }
  });

  // #269's recorded miss, raised with the author: a cell taken at the stall line is judged alone, so the next cell taken elsewhere grows the front, thins its guard, and loses it back (`docs/build-log.md`, #269).
  it('flickers on no shell but Gha’agsheblah, where two cells are lost back near her heart', () => {
    expect(report.attempts.slice(0, -1).flatMap((a) => a.flicker)).toEqual([]);
    expect(report.attempts.at(-1)!.flicker.map((f) => f.cell)).toEqual(['19,0', '21,0']);
  });

  it('finds taking the next shell better than farming the last on every rung', () => {
    expect(report.farming).toHaveLength(SHELLS.length - 2);
    expect(report.farming.filter((r) => !nextBetter(r))).toEqual([]);
  });

  it('buys every Queen power at least once', () => {
    expect(Object.entries(report.state.queen).filter(([, level]) => level === 0)).toEqual([]);
  });

  it('misses nothing but the recorded flicker', () => {
    expect(missed(report)).toEqual(["Gha'agsheblah: 2 cells taken and lost back within 10 credited minutes"]);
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
    expect(report.fell.map((f) => f.shell)).toEqual(SHELLS.map((s) => s.id));
  });

  it('runs the imported start from the built-v30 fixture’s planet time, reported and never judged', () => {
    expect(imported.levels.length).toBeGreaterThan(0);
    expect(imported.report.reached.some((m) => m.id === 'lilith-falls')).toBe(true);
  });
});
