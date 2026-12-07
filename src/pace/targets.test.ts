import { describe, expect, it } from 'vitest';
import { burst, busiestHourAfterFirst, fallBand, fallMissed, fallTarget, missed } from './targets';
import { at, attempt, report } from './report.test-helper';

describe('the chunk 02 targets', () => {
  it('are all met: first ground under 10 minutes, honey per second never 0, tending changing nothing', () => {
    expect(missed(report())).toEqual([]);
  });

  it('name each target missed, each per-attempt one with its shell', () => {
    const late = [at('first-ground', 10 / 60), ...report().reached.slice(1)];
    expect(missed(report({ reached: late, honeyZero: true, tendingChanged: true }))).toEqual([
      'Lilith: first ground at 0:10:00 into it, not under 10 minutes',
      'honey per second fell to 0',
      'tending changed the game',
    ]);
    expect(missed(report({ reached: [] }))).toEqual(['Lilith: no ground taken', 'Lilith: no deployment', 'Lilith: no deposit taken']);
  });
});

describe('changes of hands (spec 06, Settled: the cap retired)', () => {
  it('are counted, the busiest hour after the first found, and never judged', () => {
    expect(busiestHourAfterFirst(report())).toBe(4);
    expect(busiestHourAfterFirst(report({ changes: [9] }))).toBe(0);
    expect(missed(report({ changes: [30, 42, 18] }))).toEqual([]);
  });
});

describe('flicker (spec 06, Settled)', () => {
  it('is judged per attempt: none is the target, and each cell lost back is named with its shell', () => {
    expect(missed(report({ attempts: [attempt({ flicker: [{ cell: '3,0', taken: 1, lost: 1.1 }] })] }))).toEqual(['Lilith: 1 cell taken and lost back within 10 credited minutes']);
    const two = [
      { cell: '3,0', taken: 1, lost: 1.1 },
      { cell: '3,-1', taken: 2, lost: 2.05 },
    ];
    expect(missed(report({ attempts: [attempt(), attempt({ shell: 'gamaliel', from: 3, to: 3, flicker: two })] }))).toEqual(['Gamaliel: 2 cells taken and lost back within 10 credited minutes']);
  });
});

describe('the chunk 04 targets, per attempt (spec 06, Pace runner)', () => {
  it('name a first deployment or first deposit outside the attempt’s first session', () => {
    const late = [at('first-ground', 0.05), at('first-deployment', 50 / 60), at('first-deposit', 1.5)];
    expect(missed(report({ reached: late }))).toEqual(['Lilith: first deployment at 0:50:00 into it, not within the first session', 'Lilith: first deposit taken at 1:30:00 into it, not within the first session']);
  });

  it('time a later attempt’s milestones from its own start', () => {
    const gamaliel = attempt({ shell: 'gamaliel', from: 3, to: 4 });
    const reached = [...report().reached, at('lilith-falls', 2.75), at('first-ground', 3 + 5 / 60, 1), at('first-deployment', 3 + 55 / 60, 1), at('first-deposit', 3 + 49 / 60, 1)];
    expect(missed(report({ credited: 4, reached, attempts: [attempt(), gamaliel], fortMoves: [0, 1, 0, 0] }))).toEqual([
      'Gamaliel: first deployment at 0:55:00 into it, not within the first session',
    ]);
  });

  it('wait on an attempt the run ended before its window closed', () => {
    const begun = attempt({ shell: 'gamaliel', from: 3, to: 3 + 5 / 60 });
    expect(missed(report({ attempts: [attempt(), begun] }))).toEqual([]);
  });

  it('name a run in which no fort move changed anything after the first credited hour (spec 04, Guardrails)', () => {
    expect(missed(report({ fortMoves: [3, 0, 0] }))).toEqual(['no fort move changed the fort’s cell after the first hour']);
    // A run of an hour or less has no hour after the first to judge.
    expect(missed(report({ credited: 1, fortMoves: [0], attempts: [attempt({ to: 1 })] }))).toEqual([]);
  });
});

describe('the falls (spec 05 and spec 06, Pace runner)', () => {
  const fell = (...falls: ReturnType<typeof at>[]) => report({ reached: [...report().reached, ...falls], credited: Math.max(...falls.map((f) => f.hours)) });

  it('keep Lilith’s band of 2:30 to 3:30, and give each later shell its cumulative time ±15%', () => {
    expect(fallBand('lilith')).toEqual({ from: 2.5, to: 3.5 });
    expect(fallBand('gamaliel').from).toBeCloseTo(5.95);
    expect(fallBand('gamaliel').to).toBeCloseTo(8.05);
    expect(fallBand('ghagsheblah').from).toBeCloseTo(52.275);
    expect(fallBand('ghagsheblah').to).toBeCloseTo(70.725);
  });

  it('meet a fall within its band', () => {
    expect(missed(fell(at('lilith-falls', 2.5)))).toEqual([]);
    expect(missed(fell(at('lilith-falls', 3), at('gamaliel-falls', 8, 1)))).toEqual([]);
  });

  it('name a fall outside its band', () => {
    expect(missed(fell(at('lilith-falls', 2.4)))).toEqual(['Lilith fell at 2:24:00, not within 2:30 to 3:30']);
    expect(missed(fell(at('lilith-falls', 3), at('gamaliel-falls', 9, 1)))).toEqual(['Gamaliel fell at 9:00:00, not within 5:57 to 8:03']);
  });

  it('name a shell that never fell in a run past its band, and wait on a shorter one', () => {
    expect(missed(report({ credited: 10, changes: [0, 0, 0] }))).toEqual(['Lilith never fell', 'Gamaliel never fell']);
    expect(missed(report({ credited: 3.5 }))).toEqual([]);
  });
});

describe('the guardrail against a shop (spec 05, Guardrails), per attempt', () => {
  it('is met when at least 3 in 4 of an attempt’s tendings could afford at most two levels', () => {
    expect(missed(report({ attempts: [attempt({ afford: [0, 1, 2, 5] })] }))).toEqual([]);
    expect(missed(report({ attempts: [attempt({ afford: [] })] }))).toEqual([]);
  });

  it('names an attempt in which more tendings could afford more', () => {
    expect(missed(report({ attempts: [attempt({ afford: [0, 1, 3, 5] })] }))).toEqual(['Lilith: 2 of 4 tendings could afford at most 2 levels, under 3 in 4']);
  });
});

describe('the pacing law, per attempt (progression-map.md)', () => {
  it('names an attempt whose longest flat stretch is over 3 hours', () => {
    expect(missed(report({ attempts: [attempt({ longest: 3 })] }))).toEqual([]);
    expect(missed(report({ attempts: [attempt({ longest: 3.4 })] }))).toEqual(['Lilith: a flat stretch of 3.4h, over 3h']);
  });
});

describe('the farming check (spec 06, Guardrails: farming has a ceiling)', () => {
  it('is met on a rung where taking the next shell pays more jelly an hour than retaking the one beaten', () => {
    expect(missed(report({ farming: [{ retaken: 'gamaliel', retake: { jelly: 5, hours: 2 }, next: 'samael', taken: { jelly: 32, hours: 10 } }] }))).toEqual([]);
  });

  it('names a rung where retaking pays more, or the next never fell', () => {
    expect(missed(report({ farming: [{ retaken: 'gamaliel', retake: { jelly: 5, hours: 2 }, next: 'samael', taken: { jelly: 32, hours: 16 } }] }))).toEqual([
      'retaking Gamaliel yields 2.50 jelly an hour, Samael 2.00',
    ]);
    expect(missed(report({ farming: [{ retaken: 'gamaliel', retake: null, next: 'samael', taken: null }] }))).toEqual(['Samael didn’t fall within the run, so it can’t beat retaking Gamaliel']);
  });
});

describe('past Gha’agsheblah (spec 08, Pace runner)', () => {
  /** The ladder fallen at progression-map.md's times, each shell's place in `at` overriding its fall. */
  const MAP = { lilith: 3, gamaliel: 7, samael: 12.5, 'aarab-zaraq': 20, thagirion: 30, golachab: 43.5, ghagsheblah: 61.5, choronzon: 111.5, satariel: 141.5, ghagiel: 179.5, thaumiel: 224.5, 'shell-11': 285.25 };
  const ladder = (over: Partial<Record<keyof typeof MAP, number | null>> = {}, credited?: number) => {
    const falls = Object.entries({ ...MAP, ...over }).flatMap(([shell, hours], i) => (hours === null ? [] : [at(`${shell}-falls`, hours, i)]));
    return report({ reached: [...report().reached, ...falls], credited: credited ?? Math.max(...falls.map((f) => f.hours)) });
  };
  const named = (lines: string[], ...names: string[]) => lines.filter((l) => names.some((n) => l.includes(n)));

  it('give Choronzon and the supernal shells their cumulative times ±15%', () => {
    expect(fallTarget('choronzon')).toBe('94:46 to 128:14');
    expect(fallTarget('thaumiel')).toBe('190:49 to 258:11');
    expect(missed(ladder()).filter((l) => l.includes('fell') || l.includes('Shell 11') || l.includes('trend'))).toEqual([]);
    expect(named(missed(ladder({ choronzon: 76.4 })), 'Choronzon')).toEqual(['Choronzon fell at 76:24:00, not within 94:46 to 128:14']);
  });

  it('judge Shell 11 by its own time against Thaumiel’s: 1.35× ±15%', () => {
    expect(fallTarget('shell-11')).toBe('its own 1.15× to 1.55× Thaumiel’s');
    expect(fallMissed(ladder(), 'shell-11')).toBe(false);
    // Thaumiel's own 45h: 75h is 1.67×, 50h is 1.11×.
    expect(named(missed(ladder({ 'shell-11': 299.5 })), 'Shell 11')).toEqual(['Shell 11’s own time was 1.67× Thaumiel’s, not 1.15× to 1.55×']);
    expect(named(missed(ladder({ 'shell-11': 274.5 })), 'Shell 11')).toEqual(['Shell 11’s own time was 1.11× Thaumiel’s, not 1.15× to 1.55×']);
  });

  it('wait on Shell 11 until its ratio’s band has closed, then name it never fallen', () => {
    expect(fallMissed(ladder({ 'shell-11': null }, 290), 'shell-11')).toBe(false);
    expect(named(missed(ladder({ 'shell-11': null }, 295)), 'Shell 11')).toEqual(['Shell 11 never fell']);
    // Thaumiel never fell: her own miss is named, Shell 11 not judged.
    expect(named(missed(ladder({ thaumiel: null, 'shell-11': null }, 330)), 'Shell 11', 'Thaumiel')).toEqual(['Thaumiel never fell', 'Thaumiel’s own time over the 1.35× trend from Gha’agsheblah’s (59:47:14): it never fell']);
  });

  it('judge the burst: each supernal shell’s own time under the 1.35× trend from Gha’agsheblah’s', () => {
    // Gha'agsheblah's own 18h: the trend is 32.8h, 44.3h and 59.8h.
    expect(burst(ladder()).map((b) => [b.shell, b.own, +b.trend.toFixed(2), b.missed])).toEqual([
      ['satariel', 30, 32.81, false],
      ['ghagiel', 38, 44.29, false],
      ['thaumiel', 45, 59.79, false],
    ]);
    const slow = ladder({ thaumiel: 245, 'shell-11': 245 + 1.35 * 65.5 });
    expect(burst(slow).map((b) => b.missed)).toEqual([false, false, true]);
    expect(named(missed(slow), 'trend')).toEqual(['Thaumiel’s own time 65:30:00, not under the 1.35× trend from Gha’agsheblah’s (59:47:14)']);
  });

  it('wait on a supernal shell not yet fallen until its trend has passed, and judge none before Gha’agsheblah falls', () => {
    expect(burst(ladder({ ghagiel: null, thaumiel: null, 'shell-11': null }, 170)).map((b) => [b.own, b.missed])).toEqual([
      [30, false],
      [undefined, false],
      [undefined, false],
    ]);
    expect(named(missed(ladder({ ghagiel: null, thaumiel: null, 'shell-11': null }, 190)), 'trend')).toEqual(['Ghagiel’s own time over the 1.35× trend from Gha’agsheblah’s (44:17:12): it never fell']);
    expect(burst(ladder({ ghagsheblah: null, choronzon: null, satariel: null, ghagiel: null, thaumiel: null, 'shell-11': null }, 70))).toEqual([]);
  });
});
