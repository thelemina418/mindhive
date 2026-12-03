import { describe, expect, it } from 'vitest';
import { formatGrid, outsideWindow, type GridRow } from './grid';
import type { Milestone } from './run';

describe('outsideWindow (#144)', () => {
  it('flags hours before the window’s start or past its end, and not on either edge', () => {
    const w = { min: 3, max: 5 };
    expect([2.5, 3, 4, 5, 5.5].map((h) => outsideWindow(w, h, 15))).toEqual([true, false, false, false, true]);
  });

  it('reads an open end as no limit', () => {
    expect([0.2, 1, 1.5].map((h) => outsideWindow({ max: 1 }, h, 15))).toEqual([false, false, true]);
    expect([100, 200].map((h) => outsideWindow({ min: 125 }, h, 270))).toEqual([true, false]);
  });

  it('judges the hours to the minute, so credited rounding error on an edge is not flagged', () => {
    expect(outsideWindow({ min: 50, max: 60 }, 60 + 1e-9, 60)).toBe(false);
    expect(outsideWindow({ min: 50, max: 60 }, 50 - 1e-9, 60)).toBe(false);
  });

  it('flags a milestone not reached once the run went past the window’s end, and not before', () => {
    expect(outsideWindow({ min: 125, max: 145 }, undefined, 270)).toBe(true);
    expect(outsideWindow({ min: 125, max: 145 }, undefined, 60)).toBe(false);
    expect(outsideWindow({ min: 125 }, undefined, 270)).toBe(false);
  });

  it('never flags a milestone with no window', () => {
    expect(outsideWindow(undefined, 0.1, 270)).toBe(false);
    expect(outsideWindow(undefined, undefined, 270)).toBe(false);
  });
});

describe('formatGrid (#144)', () => {
  const never = () => false;
  const milestones: Milestone[] = [
    { id: 'first-conquest', label: 'First conquest', target: '≤1h', window: { max: 1 }, reached: never },
    { id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', window: { min: 3, max: 5 }, reached: never },
    { id: 'unseal-mars', label: '♂ unsealed', target: '15–60h', window: { min: 15, max: 60 }, inHive: true, reached: never },
    { id: 'first-spirit', label: 'First Spirit', target: 'recorded, not tuned', inHive: true, reached: never },
    { id: 'abyss-reached', label: 'Abyss reached', target: 'recorded, not tuned', reached: never },
    { id: 'ring-1-falls', label: 'Ring 1 falls', target: 'each Citrinitas hive', recurs: true, reached: never },
  ];
  const rows: GridRow[] = [
    {
      player: 'plain',
      seed: 1,
      endHours: 60,
      reached: [
        { id: 'first-conquest', label: 'First conquest', target: '≤1h', hours: 50 / 60 },
        { id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', hours: 2.5 },
        { id: 'unseal-mars', label: '♂ unsealed', target: '15–60h', hours: 50 / 3, hive: 3 },
        { id: 'first-spirit', label: 'First Spirit', target: 'recorded, not tuned', hours: 40, hive: 5 },
        { id: 'ring-1-falls', label: 'Ring 1 falls', target: 'each Citrinitas hive', hours: 41, hive: 5, recurs: true },
      ],
      flags: [],
    },
    {
      player: 'searching',
      seed: 42,
      endHours: 60,
      reached: [{ id: 'first-conquest', label: 'First conquest', target: '≤1h', hours: 50 / 60 }],
      flags: ['☿ unsealed at 2.5h, before 3h', 'swarm 2 at 11.0h, 1.0h after swarm 1, outside 4–8h'],
    },
  ];

  it('prints a row per player and seed, a column per milestone with its window, flagged cells marked, and each run’s flags', () => {
    // Abyss reached: no row reached it and it has no window, so it takes no column; Ring 1 recurs, so none either.
    // Searching ☿ and ♂: not reached by 60h, past both windows' ends.
    expect(formatGrid(rows, milestones)).toEqual([
      '| player    | seed | First conquest ≤1h | ☿ unsealed 3–5h | ♂ unsealed 15–60h | First Spirit  | flags                                                                             |',
      '| --------- | ---- | ------------------ | --------------- | ----------------- | ------------- | --------------------------------------------------------------------------------- |',
      '| plain     | 1    | 0.8h               | 2.5h ✗          | 16.7h, hive 3     | 40.0h, hive 5 |                                                                                   |',
      '| searching | 42   | 0.8h               | — ✗             | — ✗               | —             | ☿ unsealed at 2.5h, before 3h; swarm 2 at 11.0h, 1.0h after swarm 1, outside 4–8h |',
      '',
      '✗ outside the milestone’s window, or not reached by the run’s end once past it.',
    ]);
  });
});
