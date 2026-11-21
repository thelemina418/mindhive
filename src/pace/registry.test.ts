import { describe, expect, it } from 'vitest';
import { MILESTONES, STRATEGIES } from './registry';
import { runPace } from './run';
import { initialState } from '../engine/engine';

const placeAll = STRATEGIES.find((s) => s.id === 'place-all-allowance')!;

describe('the baseline place-all-allowance move', () => {
  it('puts Sol on B and Luna on A in the opening hive, so Sol routes through Luna', () => {
    expect(placeAll.tend(initialState(), 0).hive.contents).toEqual({
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
    });
  });

  it('changes nothing once the allowance is all placed', () => {
    const placed = placeAll.tend(initialState(), 0);
    expect(placeAll.tend(placed, 0)).toBe(placed);
  });
});

describe('the planet-level milestones', () => {
  it('reaches ☉ level 1, ☽ level 1 and ☉ level 3 at their credited hours, beside the map’s targets', () => {
    const report = runPace({ hours: 15, milestones: MILESTONES, strategies: STRATEGIES });
    const levels = report.reached.filter((m) => m.id.startsWith('level-'));
    // Sessions alternate ☉, ☽ at 50 minutes each. ☉ reaches 0.5h in session 1,
    // ☽ in session 2; ☉ passes 3h (200 minutes) in its fourth session, session 7.
    expect(levels).toEqual([
      { id: 'level-sun-1', label: '☉ level 1', target: '0.5h on ☉', hours: 50 / 60 },
      { id: 'level-moon-1', label: '☽ level 1', target: '0.5h on ☽', hours: 100 / 60 },
      { id: 'level-sun-3', label: '☉ level 3', target: '3h on ☉', hours: 350 / 60 },
    ]);
  });
});

const targetMove = STRATEGIES.find((s) => s.id === 'target-nearest-conquerable-qliphah')!;

describe('the target-nearest-conquerable-qliphah move', () => {
  it('targets the first ring-1 qliphah a placed glyph diverts into, on the first seed', () => {
    // Sol on B (2,0), Luna on A (1,0). Ring 1 in cellsWithin order is
    // (-1,0), (-1,1), (0,-1), (0,1), (1,-1): the first three border no glyph,
    // so nothing would divert; (0,1) borders Luna on A.
    const placed = placeAll.tend(initialState(), 0);
    expect(targetMove.tend(placed, 0).hive.target).toEqual({ q: 0, r: 1 });
  });

  it('targets nothing when no bordering qliphah would take any qi', () => {
    const empty = initialState();
    expect(targetMove.tend(empty, 0)).toBe(empty);
  });

  it('leaves a target already set alone', () => {
    const targeted = targetMove.tend(placeAll.tend(initialState(), 0), 0);
    expect(targetMove.tend(targeted, 0)).toBe(targeted);
  });
});
