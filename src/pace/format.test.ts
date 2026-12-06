import { describe, expect, it } from 'vitest';
import { formatGrid, formatReport } from './format';
import { initialState } from '../engine/engine';
import type { PaceReport } from './run';

const report = (over: Partial<PaceReport> = {}): PaceReport => ({
  hours: 3,
  credited: 3,
  sessions: 4,
  breathers: 4,
  reached: [
    { id: 'first-ground', label: 'First ground taken', target: 'under 10 minutes', hours: 234 / 3600 },
    { id: 'first-deployment', label: 'First deployment', target: 'within the first session', hours: 310 / 3600 },
    { id: 'first-stall', label: 'The front first stalls', target: 'reported', hours: 0.75 },
    { id: 'first-deposit', label: 'First deposit taken', target: 'within the first session', hours: 0.8 },
  ],
  gaps: [],
  tendingChanged: false,
  changes: [22, 4, 1],
  honeyZero: false,
  ground: [4, 9, 11, 12],
  fortMoves: [0, 1, 2],
  state: initialState(),
  ...over,
});

describe('formatReport', () => {
  it('prints each milestone to the second, the ground held each hour, the changes of hands per hour, honey and tending', () => {
    expect(formatReport(report(), 5)).toEqual([
      'Pace · plain player · seed 5 · 3.0h credited · 4 sessions · 4 breathers',
      '',
      '0:03:54  First ground taken  (target under 10 minutes)',
      '0:05:10  First deployment  (target within the first session)',
      '0:45:00  The front first stalls  (target reported)',
      '0:48:00  First deposit taken  (target within the first session)',
      '',
      'Ground held at each credited hour from 0 · 4 · 9 · 11 · 12',
      'Ground changed hands each credited hour · 22 · 4 · 1',
      'After the first hour, at most 4 in an hour (target at most 5).',
      'Tendings whose fort move changed its cell, each credited hour · 0 · 1 · 2',
      'After the first hour, the fort moved in 3 tendings (target at least 1).',
      'Honey per second never fell to 0.',
      'No flat stretch over 3h.',
      'Tending never changed the game.',
      '',
      'Every target met.',
    ]);
  });

  it('names each target missed', () => {
    const lines = formatReport(report({ changes: [3, 9], honeyZero: true }), 0);
    expect(lines).toContain('After the first hour, at most 9 in an hour (target at most 5) ✗');
    expect(lines).toContain('Honey per second fell to 0 ✗');
    expect(lines.slice(-2)).toEqual(['Missed: ground changed hands 9 times in a credited hour after the first, over 5', 'Missed: honey per second fell to 0']);
  });

  it('marks a run whose fort never moved after the first hour', () => {
    const lines = formatReport(report({ fortMoves: [2, 0, 0] }), 0);
    expect(lines).toContain('After the first hour, the fort moved in 0 tendings (target at least 1) ✗');
    expect(lines.at(-1)).toBe('Missed: no fort move changed the fort’s cell after the first hour');
  });
});

describe('formatGrid', () => {
  it('prints one Markdown row a seed, marking each target missed', () => {
    const late = report().reached.map((m) => (m.id === 'first-deposit' ? { ...m, hours: 1.2 } : m));
    expect(formatGrid([{ seed: 0, report: report() }, { seed: 4, report: report({ changes: [1, 7, 2], reached: late, fortMoves: [1, 0, 0] }) }])).toEqual([
      '| Seed | First ground taken (under 10 minutes) | First deployment (within the first session) | First deposit taken (within the first session) | The front first stalls | Changes of hands, busiest hour after the first (at most 5) | Changes per credited hour | Ground held at each credited hour from 0 | Fort moves per credited hour (at least one after the first hour) | Honey/s ever 0 |',
      '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
      '| 0 | 0:03:54 | 0:05:10 | 0:48:00 | 0:45:00 | 4 | 22 · 4 · 1 | 4 · 9 · 11 · 12 | 0 · 1 · 2 | no |',
      '| 4 | 0:03:54 | 0:05:10 | 1:12:00 ✗ | 0:45:00 | 7 ✗ | 1 · 7 · 2 | 4 · 9 · 11 · 12 | 1 · 0 · 0 ✗ | no |',
    ]);
  });
});
