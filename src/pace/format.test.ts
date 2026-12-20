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
      '1:00:00  Propylaia falls, its own 1:00:00  (target set by play, pinned at 1:26:11)',
      '',
      'Attempt 1 · Gamaliel · 0:00:00 to 3:00:00 credited',
      '  0:03:54 into it  First ground taken  (target under 10 minutes)',
      '  0:05:10 into it  First deployment  (target within the first session)',
      '  0:45:00 into it  The front first stalls  (target reported)',
      '  0:48:00 into it  First deposit taken  (target within the first session)',
      '  Honey at its first tending · 3500, the cheapest level 3000 (target covers it).',
      '  Longest flat stretch · 0.8h (target at most 3h).',
      '  Levels a tending could afford · 1 · 3 · 12 · 20',
      '  4 of 4 tendings could afford a level (reported; the guardrail’s at least 3 in 4).',
      '  Flicker, cells lost back within 10 credited minutes · none (target none).',
      '  Royal jelly · bounty 0 · reliquaries 0',
      '',
      'Queen powers bought by kind · Fecund 0 · Viaticum 0 · Quickening 0 · Temenos 0',
      'Queen powers never bought, for the owner to cut or merge · Fecund · Viaticum · Quickening · Temenos',
      'Achievements held, each first held at · none',
      'Ground held at each credited hour from 0 · 4 · 9 · 11 · 12',
      'Ground changed hands each credited hour (counted, not judged) · 22 · 4 · 1',
      'Levels bought by kind · Foragers 0 · Craft 0 · Stingers 0 · Brood 0 · Wax processing 0 · propolis 0',
      'Never bought · Foragers · Craft · Stingers · Brood · Wax processing',
      'Bought each tending · nothing · nothing · nothing · nothing',
      'Honey per second never fell to 0.',
      'No flat stretch over 3h.',
      'Tending never changed the game.',
      'Options granted, credited time and the shell attempted',
      '  none',
      "Longest gap between options, through Gha'agsheblah's fall · 3.0h · start (0.0h) → end of run (3.0h) (target at most 15h).",
      'Blessings at each fall',
      '  no fall',
      'Options used (target: each kind granted, used)',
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

  it('prints each shell’s fall, its cumulative and its own time beside its target, and marks one outside it or overdue', () => {
    const climbed = report({
      credited: 10,
      reached: [...report().reached, at('lilith-falls', 4), at('gamaliel-falls', 9.6, 1)],
      attempts: [attempt({ shell: 'lilith', to: 4.2, bounty: 10, reliquaries: 1 }), attempt({ from: 4.2, to: 10, powers: ['fecund', 'fecund'], bounty: 18 })],
    });
    const lines = formatReport(climbed, 0);
    expect(lines.slice(2, 7)).toEqual([
      '1:00:00  Propylaia falls, its own 1:00:00  (target set by play, pinned at 1:26:11)',
      '4:00:00  Lilith falls, its own 3:00:00  (target set by play, pinned at 4:16:15)',
      '9:36:00  Gamaliel falls, its own 5:36:00  (target 7:01 to 9:31) ✗',
      '',
      'Attempt 1 · Lilith · 0:00:00 to 4:12:00 credited',
    ]);
    expect(lines).toContain('  Royal jelly · bounty 10 · reliquaries 1');
    expect(lines).toContain('Attempt 2 · Gamaliel · 4:12:00 to 10:00:00 credited');
    expect(lines).toContain('  Queen powers bought in it · Fecund, Fecund');
    expect(lines.at(-1)).toBe('Missed: Gamaliel fell at 9:36:00, not within 7:01 to 9:31');
    expect(formatReport(report({ credited: 9 }), 0)).toContain('never    Lilith falls  (target set by play, pinned at 4:16:15) ✗');
  });

  it('reports, never judges, an attempt in which too many tendings could afford no level', () => {
    const lines = formatReport(report({ attempts: [attempt({ afford: [3, 0, 0, 2] })] }), 0);
    expect(lines).toContain('  2 of 4 tendings could afford a level (reported; the guardrail’s at least 3 in 4), short of it');
    expect(lines.at(-1)).toBe('Every target met.');
  });

  it('reports the soft targets on a shell set by play without judging them (#352)', () => {
    const late = report().reached.map((m) => (m.id === 'first-ground' ? at('first-ground', 0.5) : m));
    const lines = formatReport(report({ reached: late, attempts: [attempt({ shell: 'lilith', afford: [0, 0, 0, 1], early: { honey: 38, price: 88 } })] }), 0);
    expect(lines).toContain('  0:30:00 into it  First ground taken  (target reported: set by play)');
    expect(lines).toContain('  Honey at its first tending · 38, the cheapest level 88 (target covers it) (reported: set by play)');
    expect(lines.at(-1)).toBe('Every target met.');
  });

  it('prints each flicker of an attempt, and marks it', () => {
    const lines = formatReport(report({ attempts: [attempt({ flicker: [{ cell: '3,-1', taken: 1, lost: 1.1 }] })] }), 0);
    expect(lines).toContain('  Flicker, cells lost back within 10 credited minutes · 1 (target none) ✗');
    expect(lines).toContain('    3,-1 taken 1:00:00, lost 1:06:00');
  });

  it('counts the strength levels bought in every tending of every attempt', () => {
    const lines = formatReport(report({ buys: [['brood', 'stingers'], ['propolis'], ['waxProcessing'], ['stingers'], ['foragers', 'craft']] }), 0);
    expect(lines).toContain('Levels bought by kind · Foragers 1 · Craft 1 · Stingers 2 · Brood 1 · Wax processing 1 · propolis 1');
    expect(lines.some((l) => l.startsWith('Never bought'))).toBe(false);
  });

  it('prints the Queen powers bought by kind, flagging for the owner each never bought', () => {
    const s = tended();
    const state = acted(s, { type: 'buyPower', power: 'fecund', at: s.clock! }, { type: 'buyPower', power: 'viaticum', at: s.clock! });
    const lines = formatReport(report({ state }), 0);
    expect(lines).toContain('Queen powers bought by kind · Fecund 1 · Viaticum 1 · Quickening 0 · Temenos 0');
    expect(lines).toContain('Queen powers never bought, for the owner to cut or merge · Quickening · Temenos');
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

  it('prints what each tending bought', () => {
    const lines = formatReport(report({ buys: [['stingers', 'brood'], [], ['propolis'], ['brood']] }), 0);
    expect(lines).toContain('Bought each tending · stingers, brood · nothing · propolis · brood');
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

/** Lilith fallen in a minute's session, the hive swarming by itself to Gamaliel: its first tending, with 60 jelly spread over the state. */
function tended(): GameState {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  const back = acted(advanceTo(s, 60_000), { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
  return { ...back, jelly: D(60) };
}

describe('formatGrid', () => {
  it('prints one Markdown row a seed, each fall and each per-attempt target in order, marking each target missed', () => {
    const late = report().reached.map((m) => (m.id === 'first-deposit' ? { ...m, hours: 1.2 } : m));
    const fell = [...report().reached, at('lilith-falls', 4.25)];
    expect(
      formatGrid([
        { seed: 0, report: report({ reached: fell }) },
        { seed: 4, report: report({ changes: [1, 7, 2], reached: late, credited: 9, attempts: [attempt({ to: 9, afford: [3, 0, 0, 1], early: { honey: 1500, price: 3000 }, flicker: [{ cell: '1,0', taken: 1, lost: 1.1 }] })] }) },
      ]),
    ).toEqual([
      "| Seed | Propylaia falls (set by play, pinned at 1:26:11) | Lilith falls (set by play, pinned at 4:16:15) | Gamaliel falls (7:01 to 9:31) | Samael falls (11:42 to 15:51) | A'arab Zaraq falls (18:04 to 24:28) | Thagirion falls (26:34 to 35:58) | Golachab falls (38:03 to 51:30) | Gha'agsheblah falls (53:21 to 72:12) | Choronzon falls (95:51 to 129:42) | Satariel falls (121:21 to 164:12) | Ghagiel falls (153:39 to 207:54) | Thaumiel falls (191:54 to 259:39) | Shell 11 falls (its own 1.15× to 1.55× Thaumiel’s) | Shell 11’s own time ÷ Thaumiel’s (1.15× to 1.55×) | The burst, supernal own times (under the 1.35× trend from Gha’agsheblah’s) | Achievements held (credited) | First ground, into each attempt (under 10 minutes) | First deployment, into each attempt (within the first session) | First deposit taken, into each attempt (within the first session) | Honey at the first tending, of the cheapest level, each attempt (covers it) | Longest flat stretch, each attempt (at most 3h) | Tendings that could afford a level, each attempt (reported; the guardrail’s at least 3 in 4) | Flicker, each attempt (none) | Farming, jelly a credited hour retaken → next, each rung (the next better) | Queen powers bought | Levels bought | Honey/s ever 0 | Changes of hands, busiest hour after the first (counted) | Options granted (credited) | Longest gap between options (at most 15h) | Blessings at the last fall | Options used: nectaries deployed · nurses at the last fall (each kind granted, used) | Imported start, falls (reported) |",
      '|' + ' --- |'.repeat(34),
      '| 0 | 1:00:00 | 4:15:00 | never | never | never | never | never | never | never | never | never | never | never | — | — | none | 0:03:54 | 0:05:10 | 0:48:00 | 3500 of 3000 | 0.8h | 4 of 4 | none | — | Fecund 0 · Viaticum 0 · Quickening 0 · Temenos 0 | Foragers 0 · Craft 0 · Stingers 0 · Brood 0 · Wax processing 0 · propolis 0 | no | 4 | none | 3.0h | — | 0 · 0 | — |',
      '| 4 | 1:00:00 | never ✗ | never | never | never | never | never | never | never | never | never | never | never | — | — | none | 0:03:54 | 0:05:10 | 1:12:00 ✗ | 1500 of 3000 ✗ | 0.8h | 2 of 4 | 1 ✗ | — | Fecund 0 · Viaticum 0 · Quickening 0 · Temenos 0 | Foragers 0 · Craft 0 · Stingers 0 · Brood 0 · Wax processing 0 · propolis 0 | no | 7 | none | 9.0h | — | 0 · 0 | — |',
    ]);
  });
});
