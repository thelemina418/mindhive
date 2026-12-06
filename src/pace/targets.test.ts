import { describe, expect, it } from 'vitest';
import { initialState } from '../engine/engine';
import { busiestHourAfterFirst, missed } from './targets';
import type { PaceReport } from './run';

const report = (over: Partial<PaceReport> = {}): PaceReport => ({
  hours: 3,
  credited: 3,
  sessions: 4,
  breathers: 4,
  reached: [{ id: 'first-ground', label: 'First ground taken', target: 'under 10 minutes', hours: 4 / 60 }],
  gaps: [],
  tendingChanged: false,
  changes: [30, 5, 2],
  honeyZero: false,
  ground: [4, 9, 11, 12],
  state: initialState(),
  ...over,
});

describe('the chunk 02 targets', () => {
  it('ignore the first credited hour when finding the busiest', () => {
    expect(busiestHourAfterFirst(report())).toBe(5);
    expect(busiestHourAfterFirst(report({ changes: [9] }))).toBe(0);
  });

  it('are all met: first ground under 10 minutes, at most 5 changes an hour after the first, honey per second never 0, tending changing nothing', () => {
    expect(missed(report())).toEqual([]);
  });

  it('name each target missed', () => {
    const late = [{ id: 'first-ground', label: 'First ground taken', target: 'under 10 minutes', hours: 10 / 60 }];
    expect(missed(report({ reached: late, changes: [0, 6], honeyZero: true, tendingChanged: true }))).toEqual([
      'first ground at 0:10:00, not under 10 minutes',
      'ground changed hands 6 times in a credited hour after the first, over 5',
      'honey per second fell to 0',
      'tending changed the game',
    ]);
    expect(missed(report({ reached: [] }))).toEqual(['no ground taken']);
  });
});
