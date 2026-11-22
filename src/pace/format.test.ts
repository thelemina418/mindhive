import { describe, expect, it } from 'vitest';
import { formatReport } from './format';
import type { PaceReport } from './run';
import { initialState } from '../engine/engine';

const report: PaceReport = {
  reached: [{ id: 'a', label: 'First flow session', target: '—', hours: 50 / 60 }],
  unreached: [{ id: 'b', label: 'First swarm', target: '8–10h' }],
  gaps: [{ from: { label: 'First flow session', hours: 50 / 60 }, to: { label: '10h', hours: 10 } }],
  tendings: [],
  cycles: 15,
  endHours: 15,
  state: initialState(),
};

describe('formatReport', () => {
  it('lists each milestone as milestone · credited hours · target', () => {
    expect(formatReport(report).join('\n')).toContain('First flow session · 0.8h · target —');
  });

  it('lists unreached milestones with their targets', () => {
    expect(formatReport(report).join('\n')).toContain('First swarm · not reached · target 8–10h');
  });

  it('flags each long stretch with its bounds and length', () => {
    expect(formatReport(report).join('\n')).toContain('FLAG: 9.2h with no new milestone (First flow session 0.8h → 10h 10.0h)');
  });

  it('prints each of the other checks’ findings as a FLAG line after the stretches', () => {
    const lines = formatReport(report, ['6 sign levels bought in the tending at 3.3h']);
    expect(lines.slice(-2)).toEqual([
      'FLAG: 9.2h with no new milestone (First flow session 0.8h → 10h 10.0h)',
      'FLAG: 6 sign levels bought in the tending at 3.3h',
    ]);
  });

  it('says when no check flagged anything', () => {
    const clean = formatReport({ ...report, gaps: [] });
    expect(clean.slice(-1)).toEqual(['No stretch over 3h without a new milestone through 10h, and no other check flagged.']);
  });
});
