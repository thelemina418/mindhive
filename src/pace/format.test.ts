import { describe, expect, it } from 'vitest';
import { formatReport } from './format';
import type { PaceReport } from './run';
import { initialState } from '../engine/engine';

const report: PaceReport = {
  reached: [{ id: 'a', label: 'First focus session', target: '—', hours: 50 / 60 }],
  unreached: [{ id: 'b', label: 'First swarm', target: '8–10h' }],
  gaps: [{ from: { label: 'First focus session', hours: 50 / 60 }, to: { label: '10h', hours: 10 } }],
  tendings: [],
  cycles: 15,
  endHours: 15,
  state: initialState(),
};

describe('formatReport', () => {
  it('lists each milestone as milestone · credited hours · target', () => {
    expect(formatReport(report).join('\n')).toContain('First focus session · 0.8h · target —');
  });

  it('lists unreached milestones with their targets', () => {
    expect(formatReport(report).join('\n')).toContain('First swarm · not reached · target 8–10h');
  });

  it('flags each long stretch with its bounds and length', () => {
    expect(formatReport(report).join('\n')).toContain('FLAG: 9.2h with no new milestone (First focus session 0.8h → 10h 10.0h)');
  });

  it('prints each of the other checks’ findings as a FLAG line after the stretches', () => {
    const lines = formatReport(report, ['6 sign levels bought in the tending at 3.3h']);
    expect(lines.slice(-2)).toEqual([
      'FLAG: 9.2h with no new milestone (First focus session 0.8h → 10h 10.0h)',
      'FLAG: 6 sign levels bought in the tending at 3.3h',
    ]);
  });

  it('lists recurring milestones on one line per hive, after the one-time ones', () => {
    const ring = (n: number, hours: number, hive: number) => ({ id: `ring-${n}-falls`, label: `Ring ${n} falls`, target: '—', hours, hive, recurs: true as const });
    const lines = formatReport({ ...report, reached: [...report.reached, ring(1, 60.5, 9), ring(2, 62, 9), ring(1, 75, 10)] });
    const at = lines.indexOf('Recurring milestones, per hive (milestone credited hours)');
    expect(at).toBeGreaterThan(lines.indexOf('  First swarm · not reached · target 8–10h'));
    expect(lines.slice(at + 1, at + 3)).toEqual(['  hive 9 · Ring 1 falls 60.5h · Ring 2 falls 62.0h', '  hive 10 · Ring 1 falls 75.0h']);
    expect(lines.filter((l) => l.includes('Ring 1 falls'))).toHaveLength(2);
  });

  it('shows each Stone’s credited hours and hive on one line, the first and Multiplicatio’s, not among the per-hive lines (#62)', () => {
    const stone = (n: number, hours: number, hive: number) => ({ id: `stone-${n}`, label: `Stone ${n}`, target: '—', hours, hive, recurs: true as const });
    const lines = formatReport({
      ...report,
      reached: [...report.reached, { id: 'the-stone-is-made', label: 'The Stone is made', target: '~250h', hours: 240, hive: 20 }, stone(2, 250.5, 21), stone(3, 268, 23)],
    });
    expect(lines).toContain('  The Stone is made · 240.0h · hive 20 · target ~250h');
    expect(lines).toContain('Stones made (Stone credited hours, hive) · Stone 1 240.0h, hive 20 · Stone 2 250.5h, hive 21 · Stone 3 268.0h, hive 23');
    expect(lines.filter((l) => l.startsWith('  hive '))).toEqual([]);
  });

  it('says when no check flagged anything', () => {
    const clean = formatReport({ ...report, gaps: [] });
    expect(clean.slice(-1)).toEqual(['No stretch over 3h without a new milestone in any hive, and no other check flagged.']);
  });
});
