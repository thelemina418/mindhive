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
  const naamah = report.attempts[0]!;
  const lilith = report.attempts[1]!;

  it('plays 50-minute sessions on its seven habits in turn, each followed by its breather, and never changes the game in tending', () => {
    expect(report.state.habits.map((h) => h.planet)).toEqual(['Sun', 'Saturn', 'Jupiter', 'Mars', 'Venus', 'Mercury', 'Moon']);
    expect(report.sessions).toBeGreaterThan(4);
    expect(report.tendingChanged).toBe(false);
  });

  it('plays out the session Naamah fell in and climbs to Lilith, then to Gamaliel', () => {
    expect(report.attempts.map((a) => a.shell).slice(0, 3)).toEqual(['naamah', 'lilith', 'gamaliel']);
    // 10 ÷ 1.8, rounded: enough for Fecund's first level (spec 06, Naamah, the threshold).
    expect(naamah.bounty).toBe(6);
    expect(naamah.tribute).toBeGreaterThan(0);
    expect(lilith.powers).toEqual(['fecund']);
  });

  // Pins of the first two attempts, re-recorded by #308 from `npm run pace -- --seed 0` on its re-derived tables. Temenos isn't held yet, so the first deployment is a site raised.
  it('takes its first ground at 2:47, deploys at 2:57, takes the ×4 in her court at 16:51 and fells Naamah at 58:03, credited', () => {
    expect(report.reached.filter((m) => m.attempt === 0).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-ground', 167],
      ['first-deployment', 177],
      ['first-deposit', 1011],
      ['naamah-falls', 3483],
    ]);
  });

  it('takes Lilith’s first ground 1:51 into her attempt, first stalls at 3:20:00 and fells her at 4:06:54, credited', () => {
    expect(report.reached.filter((m) => m.attempt === 1).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-ground', 6111],
      ['first-deployment', 6257],
      ['first-deposit', 6552],
      ['first-stall', 12000],
      ['lilith-falls', 14814],
    ]);
  });

  it('changes hands many cells an hour on its way to the first hearts, holds ground in steps, and moves its fort', () => {
    expect(report.changes.slice(0, 3)).toEqual([19, 11, 27]);
    expect(report.ground.slice(0, 3)).toEqual([4, 23, 15]);
    expect(report.fortMoves.slice(0, 3)).toEqual([1, 0, 1]);
  });

  it('could afford one level a tending on Naamah and Lilith, and buys stingers (spec 05, Pace runner)', () => {
    expect(naamah.afford).toEqual([1]);
    expect(lilith.afford).toEqual([1, 1]);
    expect(report.buys.slice(0, 3)).toEqual([['stingers'], ['stingers'], ['stingers']]);
  });

  // Pins of the climb, re-recorded by #308 from `npm run pace -- --seed 0` (CI's pace run prints it) on its re-derived tables.
  it('fells each shell at its pinned credited time, through Shell 11 at 239:18:59', () => {
    expect(report.reached.filter((m) => m.id.endsWith('-falls')).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['naamah-falls', 3483],
      ['lilith-falls', 14814],
      ['gamaliel-falls', 30000],
      ['samael-falls', 48000],
      ['aarab-zaraq-falls', 74798],
      ['thagirion-falls', 110195],
      ['golachab-falls', 157036],
      ['ghagsheblah-falls', 227834],
      ['choronzon-falls', 366000],
      ['satariel-falls', 471000],
      ['ghagiel-falls', 560612],
      ['thaumiel-falls', 696337],
      ['shell-11-falls', 861539],
    ]);
    expect(report.sessions).toBe(287);
  });

  it('buys its Queen powers cheapest first in each bivouac', () => {
    expect(report.attempts.map((a) => a.powers)).toEqual([
      [],
      ['fecund'],
      ['viaticum'],
      ['fecund'],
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

  // The ladder's targets (spec 06 and spec 08, Pace targets), on #308's tables.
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

  // #308 met the flat stretches and flicker #291 recorded as misses (`docs/build-log.md`, #308).
  it('keeps every flat stretch under 3 hours', () => {
    expect(report.attempts.filter((a) => a.longest > 3).map((a) => a.shell)).toEqual([]);
  });

  it('flickers on no shell', () => {
    expect(report.attempts.map((a) => a.flicker.length)).toEqual(report.attempts.map(() => 0));
  });

  it('finds taking the next shell better than farming the last on every rung', () => {
    // A rung for each fall from Gamaliel's to Thaumiel's: none for Naamah's or Lilith's, nor Shell 11's, where the run ends.
    expect(report.farming).toHaveLength(CLIMBED.length - 3);
    expect(report.farming.filter((r) => !nextBetter(r))).toEqual([]);
  });

  it('buys every Queen power at least once', () => {
    expect(Object.entries(report.state.queen).filter(([, level]) => level === 0)).toEqual([]);
  });

  it('misses nothing', () => {
    expect(missed(report)).toEqual([]);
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
