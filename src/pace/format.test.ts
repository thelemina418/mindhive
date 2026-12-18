import { describe, expect, it } from 'vitest';
import { formatGrid, formatReport } from './format';
import { at, attempt, report } from './report.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, type GameState } from '../engine/engine';
import { lastCell } from '../engine/ground.test-helper';
import { D } from '../engine/num';

describe('formatReport', () => {
  it('prints each attempt’s milestones into it and its targets, then the ground, the changes of hands counted, honey and tending', () => {
    expect(formatReport(report(), 5)).toEqual([
      'Pace · plain player · seed 5 · 3.0h credited · 4 sessions · 4 breathers',
      '',
      '1:00:00  Propylaia falls, its own 1:00:00  (target 0:40 to 1:40)',
      '',
      'Attempt 1 · Lilith · 0:00:00 to 3:00:00 credited',
      '  0:03:54 into it  First ground taken  (target under 10 minutes)',
      '  0:05:10 into it  First deployment  (target within the first session)',
      '  0:45:00 into it  The front first stalls  (target reported)',
      '  0:48:00 into it  First deposit taken  (target within the first session)',
      '  Honey 30 minutes into it · 3500, the cheapest level 3000 (target covers it).',
      '  Longest flat stretch · 0.8h (target at most 3h).',
      '  Levels a tending could afford · 0 · 1 · 2 · 2',
      '  4 of 4 tendings could afford at most 2 levels (target at least 3 in 4).',
      '  Flicker, cells lost back within 10 credited minutes · none (target none).',
      '  Royal jelly · bounty 0 · tribute 0.00',
      '',
      'Queen powers bought by kind · Fecund 0 · Viaticum 0 · Quickening 0 · Temenos 0',
      'Queen powers never bought, for the owner to cut or merge · Fecund · Viaticum · Quickening · Temenos',
      'Achievements held, each first held at · none',
      'Ground held at each credited hour from 0 · 4 · 9 · 11 · 12',
      'Ground changed hands each credited hour (counted, not judged) · 22 · 4 · 1',
      'Tendings whose fort move changed its cell, each credited hour · 0 · 1 · 2',
      'After the first hour, the fort moved in 3 tendings (target at least 1).',
      'Levels bought by kind · Foragers 0 · Craft 0 · Stingers 0 · Brood 0 · allowance points 0',
      'Never bought · Foragers · Craft · Stingers · Brood',
      'Bought each tending · nothing · nothing · nothing · nothing',
      'Fallback buys (the cheapest, when no copy took ground within 3h) · 0',
      'Honey per second never fell to 0.',
      'No flat stretch over 3h.',
      'Tending never changed the game.',
      'Options granted, credited time and the shell attempted',
      '  none',
      "Longest gap between options, through Gha'agsheblah's fall · 3.0h · start (0.0h) → end of run (3.0h) (target at most 15h).",
      'Blessings at each fall',
      '  no fall',
      'Options used (target: each kind granted, used)',
      '  Spurs deployed, each attempt · 0',
      '  Nectaries deployed, each attempt · 0',
      '  Nurses at each fall · no fall',
      'Options never used, for the author to cut or change · none.',
      '',
      'Every target met.',
    ]);
  });

  it('names each target missed, and no longer judges changes of hands', () => {
    const lines = formatReport(report({ changes: [3, 9], honeyZero: true }), 0);
    expect(lines).toContain('Ground changed hands each credited hour (counted, not judged) · 3 · 9');
    expect(lines).toContain('Honey per second fell to 0 ✗');
    expect(lines.slice(-1)).toEqual(['Missed: honey per second fell to 0']);
  });

  it('marks a run whose fort never moved after the first hour', () => {
    const lines = formatReport(report({ fortMoves: [2, 0, 0] }), 0);
    expect(lines).toContain('After the first hour, the fort moved in 0 tendings (target at least 1) ✗');
    expect(lines.at(-1)).toBe('Missed: no fort move changed the fort’s cell after the first hour');
  });

  it('prints each shell’s fall, its cumulative and its own time beside its target, and marks one outside it or overdue', () => {
    const climbed = report({
      credited: 10,
      reached: [...report().reached, at('lilith-falls', 4), at('gamaliel-falls', 9.5, 1)],
      attempts: [attempt({ to: 4.2, bounty: 10, tribute: 0.04 }), attempt({ shell: 'gamaliel', from: 4.2, to: 10, powers: ['fecund', 'fecund'], bounty: 18 })],
    });
    const lines = formatReport(climbed, 0);
    expect(lines.slice(2, 7)).toEqual([
      '1:00:00  Propylaia falls, its own 1:00:00  (target 0:40 to 1:40)',
      '4:00:00  Lilith falls, its own 3:00:00  (target 3:30 to 4:30)',
      '9:30:00  Gamaliel falls, its own 5:30:00  (target 6:48 to 9:12) ✗',
      '',
      'Attempt 1 · Lilith · 0:00:00 to 4:12:00 credited',
    ]);
    expect(lines).toContain('  Royal jelly · bounty 10 · tribute 0.04');
    expect(lines).toContain('Attempt 2 · Gamaliel · 4:12:00 to 10:00:00 credited');
    expect(lines).toContain('  Queen powers bought before it · Fecund, Fecund');
    expect(lines.at(-1)).toBe('Missed: Gamaliel fell at 9:30:00, not within 6:48 to 9:12');
    expect(formatReport(report({ credited: 5 }), 0)).toContain('never    Lilith falls  (target 3:30 to 4:30) ✗');
  });

  it('marks an attempt in which too many tendings could afford more than two levels', () => {
    const lines = formatReport(report({ attempts: [attempt({ afford: [3, 1, 4, 2] })] }), 0);
    expect(lines).toContain('  2 of 4 tendings could afford at most 2 levels (target at least 3 in 4) ✗');
    expect(lines.at(-1)).toBe('Missed: Lilith: 2 of 4 tendings could afford at most 2 levels, under 3 in 4');
  });

  it('prints each flicker of an attempt, and marks it', () => {
    const lines = formatReport(report({ attempts: [attempt({ flicker: [{ cell: '3,-1', taken: 1, lost: 1.1 }] })] }), 0);
    expect(lines).toContain('  Flicker, cells lost back within 10 credited minutes · 1 (target none) ✗');
    expect(lines).toContain('    3,-1 taken 1:00:00, lost 1:06:00');
  });

  it('counts the strength levels bought in every tending of every attempt', () => {
    const lines = formatReport(report({ buys: [['brood', 'stingers'], ['point'], [], ['stingers'], ['foragers', 'craft']] }), 0);
    expect(lines).toContain('Levels bought by kind · Foragers 1 · Craft 1 · Stingers 2 · Brood 1 · allowance points 1');
    expect(lines.some((l) => l.startsWith('Never bought'))).toBe(false);
  });

  it('prints the Queen powers bought by kind, flagging for the owner each never bought', () => {
    const s = bivouac();
    const state = acted(s, { type: 'buyPower', power: 'fecund', at: s.clock! }, { type: 'buyPower', power: 'viaticum', at: s.clock! }, { type: 'buyPower', power: 'quickening', at: s.clock! });
    const lines = formatReport(report({ state }), 0);
    expect(lines).toContain('Queen powers bought by kind · Fecund 1 · Viaticum 1 · Quickening 1 · Temenos 0');
    expect(lines).toContain('Queen powers never bought, for the owner to cut or merge · Temenos');
  });

  it('prints the farming check, a rung a line, marking one where retaking pays more', () => {
    const farming = [
      { retaken: 'gamaliel' as const, retake: { jelly: 5, hours: 2 }, next: 'samael' as const, taken: { jelly: 32, hours: 10 } },
      { retaken: 'samael' as const, retake: { jelly: 8, hours: 2 }, next: 'aarab-zaraq' as const, taken: null },
    ];
    const lines = formatReport(report({ farming }), 0);
    expect(lines).toContain('Farming check, royal jelly a credited hour (target: the next better on every rung)');
    expect(lines).toContain('  Gamaliel retaken 2.50 (5.00 over 2.0h) · Samael taken 3.20 (32.00 over 10.0h).');
    expect(lines).toContain('  Samael retaken 4.00 (8.00 over 2.0h) · A\'arab Zaraq taken 0.00 (didn’t fall) ✗');
  });

  it('prints what each tending bought, and how many buys were the fallback', () => {
    const lines = formatReport(report({ buys: [['stingers', 'brood'], [], ['point'], ['brood']], fallbacks: 1 }), 0);
    expect(lines).toContain('Bought each tending · stingers, brood · nothing · point · brood');
    expect(lines).toContain('Fallback buys (the cheapest, when no copy took ground within 3h) · 1');
  });
});

describe('formatReport past Gha’agsheblah (spec 08, Pace runner)', () => {
  /** The ladder from Golachab's fall, at progression-map.md's times unless `over` moves one; null leaves it unfallen. */
  const ladder = (over: Record<string, number | null> = {}, credited?: number) => {
    const times = { golachab: 43.5, ghagsheblah: 61.5, choronzon: 111.5, satariel: 141.5, ghagiel: 179.5, thaumiel: 224.5, 'shell-11': 285.25, ...over };
    const falls = Object.entries(times).flatMap(([shell, hours]) => (hours === null ? [] : [at(`${shell}-falls`, hours)]));
    return report({ reached: [...report().reached, ...falls], credited: credited ?? Math.max(...falls.map((f) => f.hours)) });
  };

  it('prints Shell 11’s fall with its own time’s ratio to Thaumiel’s, against its band', () => {
    expect(formatReport(ladder(), 0)).toContain('285:15:00  Shell 11 falls, its own 60:45:00, 1.35× Thaumiel’s  (target its own 1.15× to 1.55× Thaumiel’s)');
    expect(formatReport(ladder({ 'shell-11': 299.5 }), 0)).toContain('299:30:00  Shell 11 falls, its own 75:00:00, 1.67× Thaumiel’s  (target its own 1.15× to 1.55× Thaumiel’s) ✗');
  });

  it('prints the burst: each supernal shell’s own time against the trend from Gha’agsheblah’s', () => {
    const lines = formatReport(ladder({ thaumiel: 245, 'shell-11': null }, 250), 0);
    const from = lines.indexOf('The burst, each supernal shell’s own time under the 1.35× trend from Gha’agsheblah’s own 18:00:00');
    expect(lines.slice(from + 1, from + 4)).toEqual(['  Satariel 30:00:00 (trend 32:48:18).', '  Ghagiel 38:00:00 (trend 44:17:12).', '  Thaumiel 65:30:00 (trend 59:47:14) ✗']);
    expect(formatReport(ladder({ ghagiel: null, thaumiel: null, 'shell-11': null }, 150), 0)).toContain('  Ghagiel not fallen (trend 44:17:12).');
    expect(formatReport(report(), 0).filter((l) => l.includes('burst'))).toEqual([]);
  });

  it('prints each achievement held, and when it was first held', () => {
    const held = report({ achievements: [{ id: 'transitus', hours: 111.5 }, { id: 'corona', hours: 224.5 }] });
    expect(formatReport(held, 0)).toContain('Achievements held, each first held at · Transitus 111:30:00 · Corona 224:30:00');
    expect(formatReport(report(), 0)).toContain('Achievements held, each first held at · none');
  });

  it('give the grid Shell 11’s fall, its ratio, the burst and the achievements held', () => {
    const [head, , row] = formatGrid([{ seed: 1, report: { ...ladder({ thaumiel: 245, 'shell-11': 245 + 1.35 * 65.5 }), achievements: [{ id: 'transitus', hours: 111.5 }] } }]);
    const cell = (name: string) => row!.split(' | ')[head!.split(' | ').findIndex((h) => h.startsWith(name))];
    expect(cell('Shell 11 falls')).toBe('333:25:30');
    expect(cell('Shell 11’s own time')).toBe('1.35×');
    expect(cell('The burst')).toBe('30.0h · 38.0h · 65.5h ✗');
    expect(cell('Achievements held')).toBe('Transitus 111.5h');
  });
});

/** Lilith fallen in a minute's session and swarmed: the bivouac, with 60 jelly spread over the state. */
function bivouac(): GameState {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  const back = acted(advanceTo(s, 60_000), { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
  return acted({ ...back, jelly: D(60) }, { type: 'swarm', at: 60_000 });
}

describe('formatGrid', () => {
  it('prints one Markdown row a seed, each fall and each per-attempt target in order, marking each target missed', () => {
    const late = report().reached.map((m) => (m.id === 'first-deposit' ? { ...m, hours: 1.2 } : m));
    const fell = [...report().reached, at('lilith-falls', 4.25)];
    expect(
      formatGrid([
        { seed: 0, report: report({ reached: fell }) },
        { seed: 4, report: report({ changes: [1, 7, 2], reached: late, fortMoves: [1, 0, 0], credited: 5, attempts: [attempt({ to: 5, afford: [3, 3, 1, 0], early: { honey: 1500, price: 3000 }, flicker: [{ cell: '1,0', taken: 1, lost: 1.1 }] })] }) },
      ]),
    ).toEqual([
      "| Seed | Propylaia falls (0:40 to 1:40) | Lilith falls (3:30 to 4:30) | Gamaliel falls (6:48 to 9:12) | Samael falls (11:28 to 15:32) | A'arab Zaraq falls (17:51 to 24:09) | Thagirion falls (26:21 to 35:39) | Golachab falls (37:49 to 51:11) | Gha'agsheblah falls (53:07 to 71:53) | Choronzon falls (95:37 to 129:23) | Satariel falls (121:07 to 163:53) | Ghagiel falls (153:25 to 207:35) | Thaumiel falls (191:40 to 259:20) | Shell 11 falls (its own 1.15× to 1.55× Thaumiel’s) | Shell 11’s own time ÷ Thaumiel’s (1.15× to 1.55×) | The burst, supernal own times (under the 1.35× trend from Gha’agsheblah’s) | Achievements held (credited) | First ground, into each attempt (under 10 minutes) | First deployment, into each attempt (within the first session) | First deposit taken, into each attempt (within the first session) | Honey 30 minutes in, of the cheapest level, each attempt (covers it) | Longest flat stretch, each attempt (at most 3h) | Tendings that could afford at most 2 levels, each attempt (at least 3 in 4) | Flicker, each attempt (none) | Farming, jelly a credited hour retaken → next, each rung (the next better) | Queen powers bought | Levels bought | Fallback buys | Fort moves after the first hour (at least one) | Honey/s ever 0 | Changes of hands, busiest hour after the first (counted) | Options granted (credited) | Longest gap between options (at most 15h) | Blessings at the last fall | Options used: spurs · nectaries deployed · nurses at the last fall (each kind granted, used) | Imported start, falls (reported) |",
      '|' + ' --- |'.repeat(36),
      '| 0 | 1:00:00 | 4:15:00 | never | never | never | never | never | never | never | never | never | never | never | — | — | none | 0:03:54 | 0:05:10 | 0:48:00 | 3500 of 3000 | 0.8h | 4 of 4 | none | — | Fecund 0 · Viaticum 0 · Quickening 0 · Temenos 0 | Foragers 0 · Craft 0 · Stingers 0 · Brood 0 · allowance points 0 | 0 | 3 | no | 4 | none | 3.0h | — | 0 · 0 · 0 | — |',
      '| 4 | 1:00:00 | never ✗ | never | never | never | never | never | never | never | never | never | never | never | — | — | none | 0:03:54 | 0:05:10 | 1:12:00 ✗ | 1500 of 3000 ✗ | 0.8h | 2 of 4 ✗ | 1 ✗ | — | Fecund 0 · Viaticum 0 · Quickening 0 · Temenos 0 | Foragers 0 · Craft 0 · Stingers 0 · Brood 0 · allowance points 0 | 0 | 0 ✗ | no | 7 | none | 5.0h | — | 0 · 0 · 0 | — |',
    ]);
  });
});
