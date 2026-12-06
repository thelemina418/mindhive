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
  events: [],
  gaps: [],
  afford: [0, 1, 2, 2],
  buys: [[], [], [], []],
  fallbacks: 0,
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

describe('the chunk 05 targets', () => {
  const fall = (hours: number) => ({ id: 'lilith-falls', label: 'Lilith falls', target: '2:30 to 3:30', hours });
  const fell = (hours: number) => report({ reached: [...report().reached, fall(hours)], credited: hours });

  it('meet a fall of Lilith within 2:30 to 3:30 credited', () => {
    expect(missed(fell(2.5))).toEqual([]);
    expect(missed(fell(3.5))).toEqual([]);
  });

  it('name a fall outside the band', () => {
    expect(missed(fell(2.4))).toEqual(['Lilith fell at 2:24:00, not within 2:30 to 3:30']);
    expect(missed(fell(4))).toEqual(['Lilith fell at 4:00:00, not within 2:30 to 3:30']);
  });

  it('name a run past the band in which she never fell, and wait on a shorter one', () => {
    expect(missed(report({ credited: 10, changes: [0, 0, 0] }))).toEqual(['Lilith never fell']);
    expect(missed(report({ credited: 3.5 }))).toEqual([]);
  });
});

describe('the guardrail against a shop (spec 05, Guardrails)', () => {
  it('is met when at least 3 in 4 tendings could afford at most two levels', () => {
    expect(missed(report({ afford: [0, 1, 2, 5] }))).toEqual([]);
    expect(missed(report({ afford: [] }))).toEqual([]);
  });

  it('names a run in which more tendings could afford more', () => {
    expect(missed(report({ afford: [0, 1, 3, 5] }))).toEqual(['2 of 4 tendings could afford at most 2 levels, under 3 in 4']);
  });
});
