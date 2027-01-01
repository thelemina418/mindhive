import { describe, expect, it } from 'vitest';
import { isSession } from '../engine/engine';
import { ROTATION } from './cycle';
import { nextBetter } from './farming';
import { formatReport } from './format';
import { CLIMBED, LADDER_HOURS, runPace } from './run';
import { earlyMissed } from './early';
import { burst, fallMissed, into, isPinned, missed, prose } from './targets';

/** The shells with no numbers of their own yet: Choronzon and all past it. */
const STAND_INS: readonly string[] = CLIMBED.slice(8).map((s) => s.id);

/**
 * The pins of the plain player's climb on the deeper hive (spec 09), recorded
 * by #490 from this run on seed 0. The shells through Gha'agsheblah carry
 * numbers of their own; Choronzon to Shell 11 hold stand-ins until each has a
 * design, so what they miss is pinned by name and judged by no one yet.
 */
describe('the plain player on the ladder', () => {
  const began = performance.now();
  const report = runPace(LADDER_HOURS);
  // The whole report in the log, so a pace run in CI shows the ladder (spec 06 to spec 08, Pace runner); the imported start is `imported.pace.test.ts`'s, run beside it.
  console.log(formatReport(report, 0).join('\n'));
  console.log(`Seed 0 to ${report.credited.toFixed(1)}h credited took ${((performance.now() - began) / 60_000).toFixed(1)} minutes`);
  const propylaia = report.attempts[0]!;
  const lilith = report.attempts[1]!;

  it('gives its 50-minute sessions to the seven planets in turn, each followed by its breather, and never changes the game in tending', () => {
    expect(report.state.history.filter(isSession).slice(0, 7).map((e) => e.planet)).toEqual(ROTATION);
    expect(report.sessions).toBeGreaterThan(4);
    expect(report.tendingChanged).toBe(false);
  });

  it('plays out the session Propylaia fell in and climbs to Lilith, then to Gamaliel', () => {
    expect(report.attempts.map((a) => a.shell).slice(0, 3)).toEqual(['propylaia', 'lilith', 'gamaliel']);
    // 30 ÷ 2: three first levels of the five powers on offer (spec 09, What lasts); a reliquary of Lilith's pays for a fourth.
    expect(propylaia.bounty).toBe(15);
    expect(propylaia.reliquaries).toBe(0);
    expect(lilith.powers).toEqual(['Venus', 'Sun', 'Mars', 'Jupiter']);
  });

  // Pins of the first two attempts, both set by play (ADR 0019), the same on every seed to six minutes.
  it('first stalls at 10:00, takes its first ground at 10:29 and its first deposit at 42:04, and fells Propylaia at 1:24:30, credited', () => {
    expect(report.reached.filter((m) => m.attempt === 0).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-stall', 600],
      ['first-ground', 629],
      ['first-deposit', 2524],
      ['propylaia-falls', 5070],
    ]);
  });

  it('first stalls 10:00 into Lilith, takes its first ground at 11:37 and fells it at 5:00:00, credited', () => {
    expect(report.reached.filter((m) => m.attempt === 1).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['first-stall', 6600],
      ['first-ground', 6697],
      ['first-deposit', 8723],
      ['lilith-falls', 18000],
    ]);
  });

  it('changes hands many cells an hour on its way to the first hearts, and holds ground in steps', () => {
    expect(report.changes.slice(0, 3)).toEqual([8, 16, 26]);
    expect(report.ground.slice(0, 3)).toEqual([4, 12, 5]);
  });

  it('spends its honey each tending on the cheapest building levels, the armoury first on a tie (spec 09, The plain player)', () => {
    expect(propylaia.afford).toEqual([4, 12]);
    expect(lilith.afford).toEqual([1, 19, 8, 7]);
    // The 540 honey a new game starts with.
    expect(report.buys[0]).toEqual(['armoury', 'heart', 'nursery', 'lodge']);
  });

  // The early level (#352): at every attempt's first tending the honey covers the cheapest level, but on the stand-ins, which still begin with 160.
  it('could buy a level at the first tending of every attempt through Gha’agsheblah', () => {
    expect(report.attempts.map((a) => a.early?.price)).toEqual([120, 420, 420, 420, 420, 420, 420, 420, 420, 420, 420, 420, 420]);
    expect(report.attempts.map((a) => a.early?.honey)).toEqual([540, 540, 780, 900, 900, 900, 900, 900, 160, 160, 160, 160, 160]);
    expect(report.attempts.filter((a) => earlyMissed(a.early)).map((a) => a.shell)).toEqual(STAND_INS);
  });

  it('fells each shell at its pinned credited time, Gha’agsheblah at 62:50:34', () => {
    expect(report.reached.filter((m) => m.id.endsWith('-falls')).map((m) => [m.id, Math.round(m.hours * 3600)])).toEqual([
      ['propylaia-falls', 5070],
      ['lilith-falls', 18000],
      ['gamaliel-falls', 30898],
      ['samael-falls', 54750],
      ['aarab-zaraq-falls', 84124],
      ['thagirion-falls', 120000],
      ['golachab-falls', 162442],
      ['ghagsheblah-falls', 226234],
      ['choronzon-falls', 258711],
      ['satariel-falls', 281263],
      ['ghagiel-falls', 309241],
      ['thaumiel-falls', 339000],
      ['shell-11-falls', 371545],
    ]);
    expect(report.sessions).toBe(123);
  });

  it('buys a Queen power’s level cheapest first, one of each before a second of any, as many an attempt as its jelly covers', () => {
    expect(report.attempts.map((a) => a.powers.length)).toEqual([0, 4, 8, 10, 10, 10, 8, 9, 14, 18, 7, 8, 9]);
    expect(new Set(report.attempts.flatMap((a) => a.powers).slice(0, 6)).size).toBe(6);
  });

  // The ladder's targets (spec 06 and spec 08, Pace targets).
  it('fells every shell through Gha’agsheblah within its band, and the stand-ins past it early', () => {
    expect(CLIMBED.filter((s) => !isPinned(s.id) && fallMissed(report, s.id)).map((s) => s.id)).toEqual(STAND_INS);
  });

  it('meets every per-attempt target from Gamaliel to Gha’agsheblah: first ground under 10 minutes, first deposit about in the first session', () => {
    for (const [i, a] of report.attempts.entries()) {
      if (isPinned(a.shell) || STAND_INS.includes(a.shell)) continue;
      expect(into(report, i, 'first-ground')! * 60, a.shell).toBeLessThan(10);
      // Misses pinned by #490: on seed 0 Golachab's and Gha'agsheblah's first deposits come minutes into the second session.
      expect(into(report, i, 'first-deposit')! * 60, a.shell).toBeLessThan(a.shell === 'golachab' || a.shell === 'ghagsheblah' ? 55 : 50);
    }
  });

  // The hard checks hold on the pinned shells too (#352).
  it('keeps every flat stretch under 3 hours, Propylaia’s and Lilith’s included', () => {
    expect(report.attempts.filter((a) => a.longest > 3).map((a) => a.shell)).toEqual([]);
  });

  // Misses pinned by #490. A breather credits no time, so Lilith's two are cells taken and lost in one.
  it('flickers twice on Lilith, in a breather, and once on Golachab', () => {
    expect(report.attempts.map((a) => a.flicker.length)).toEqual([0, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
    expect(lilith.flicker.map((f) => f.cell)).toEqual(['3,-2', '0,3']);
  });

  it('finds taking the next shell better than farming the last on every rung', () => {
    // A rung for each fall from Gamaliel's to Thaumiel's: none for Propylaia's or Lilith's, nor Shell 11's, where the run ends.
    expect(report.farming).toHaveLength(CLIMBED.length - 3);
    expect(report.farming.filter((r) => !nextBetter(r))).toEqual([]);
  });

  it('buys each lever’s Queen power at least once, and never the one over a new hive’s honey', () => {
    expect(Object.entries(report.state.queen).filter(([, level]) => level === 0)).toEqual([['stores', 0]]);
  });

  // Every miss through Gha'agsheblah, by name (#490): the two above, and first deposits minutes late.
  it('misses only what #490 pinned on the shells with numbers of their own', () => {
    const own = report.attempts.map((a) => prose(a.shell)).filter((_, i) => !STAND_INS.includes(report.attempts[i]!.shell));
    expect(missed(report).filter((m) => own.some((name) => m.startsWith(name)))).toEqual([
      'Galleria: 2 cells taken and lost back within 10 credited minutes',
      'Philanthus: first deposit taken at 0:52:39 into it, not within the first session',
      'Philanthus: 1 cell taken and lost back within 10 credited minutes',
      'Mellivora: first deposit taken at 0:51:51 into it, not within the first session',
    ]);
  });

  it('reads each shell’s fall once, in ladder order', () => {
    expect(report.fell.map((f) => f.shell)).toEqual(CLIMBED.map((s) => s.id));
  });

  it('fells the three supernal shells under the 1.35× trend from Gha’agsheblah’s own time, as stand-ins do', () => {
    expect(burst(report).filter((b) => b.missed)).toEqual([]);
  });

  it('ends at Hollow 11’s fall, holding Transitus and Corona from Choronzon’s and Thaumiel’s', () => {
    expect(report.reached.at(-1)?.id).toBe('shell-11-falls');
    expect(report.achievements.map((a) => a.id)).toEqual(expect.arrayContaining(['transitus', 'corona']));
  });
});
