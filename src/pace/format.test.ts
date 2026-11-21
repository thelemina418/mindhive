import { describe, expect, it } from 'vitest';
import { formatReport } from './format';
import type { PaceReport } from './run';
import { initialState } from '../engine/engine';

const report: PaceReport = {
  reached: [{ id: 'a', label: 'First flow session', target: '—', hours: 50 / 60 }],
  unreached: [{ id: 'b', label: 'First swarm', target: '8–10h' }],
  gaps: [{ from: { label: 'First flow session', hours: 50 / 60 }, to: { label: 'end of run', hours: 15 } }],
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
    expect(formatReport(report).join('\n')).toContain('FLAG: 14.2h with no new milestone (First flow session 0.8h → end of run 15.0h)');
  });
});
