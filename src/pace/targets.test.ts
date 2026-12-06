import { describe, expect, it } from 'vitest';
import { initialState } from '../engine/engine';
import { busiestHourAfterFirst, missed } from './targets';
import type { PaceReport } from './run';

const report = (over: Partial<PaceReport> = {}): PaceReport => ({
  hours: 3,
  credited: 3,
  sessions: 4,
  breathers: 4,
  reached: [
    { id: 'first-ground', label: 'First ground taken', target: 'under 10 minutes', hours: 4 / 60 },
    { id: 'first-deployment', label: 'First deployment', target: 'within the first session', hours: 5 / 60 },
    { id: 'first-deposit', label: 'First deposit taken', target: 'within the first session', hours: 20 / 60 },
  ],
  gaps: [],
  tendingChanged: false,
  changes: [30, 5, 2],
  honeyZero: false,
  ground: [4, 9, 11, 12],
  fortMoves: [0, 1, 0],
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
    const late = [{ id: 'first-ground', label: 'First ground taken', target: 'under 10 minutes', hours: 10 / 60 }, ...report().reached.slice(1)];
    expect(missed(report({ reached: late, changes: [0, 6], honeyZero: true, tendingChanged: true }))).toEqual([
      'first ground at 0:10:00, not under 10 minutes',
      'ground changed hands 6 times in a credited hour after the first, over 5',
      'honey per second fell to 0',
      'tending changed the game',
    ]);
    expect(missed(report({ reached: [] }))).toEqual(['no ground taken', 'no deployment', 'no deposit taken']);
  });

  it('name a first deployment or first deposit outside the first session (spec 04, Pace targets)', () => {
    const [ground] = report().reached;
    const late = [
      ground!,
      { id: 'first-deployment', label: 'First deployment', target: 'within the first session', hours: 50 / 60 },
      { id: 'first-deposit', label: 'First deposit taken', target: 'within the first session', hours: 1.5 },
    ];
    expect(missed(report({ reached: late }))).toEqual(['first deployment at 0:50:00, not within the first session', 'first deposit taken at 1:30:00, not within the first session']);
  });

  it('name a run in which no fort move changed anything after the first credited hour (spec 04, Guardrails)', () => {
    expect(missed(report({ fortMoves: [3, 0, 0] }))).toEqual(['no fort move changed the fort’s cell after the first hour']);
    // A run of an hour or less has no hour after the first to judge.
    expect(missed(report({ credited: 1, fortMoves: [0] }))).toEqual([]);
  });
});
