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

  it('places a Conduit like a non-source glyph, filling the gap on a source’s route', () => {
    // Allowance edited on the hive, as engine fixtures do: one Sol and one Conduit.
    const start = initialState();
    const state = { ...start, hive: { ...start.hive, allowance: { planets: { Sun: 1 }, sigils: { Conduit: 1 } } } };
    expect(placeAll.tend(state, 0).hive.contents).toEqual({
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'sigil', sigil: 'Conduit' },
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

  it('moves a glyph to border a qliphah nothing diverts into, so a default run conquers all of ring 1', () => {
    const { state } = runPace({ hours: 10, milestones: [], strategies: STRATEGIES });
    const ring1 = ['-1,0', '-1,1', '0,-1', '0,1', '1,-1'];
    expect([...state.hive.conquered].sort()).toEqual(expect.arrayContaining(ring1));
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

describe('the conquest milestones', () => {
  it('registers First conquest, ☿ unsealed and ♀ unsealed beside the map’s targets', () => {
    const conquest = MILESTONES.filter((m) => ['first-conquest', 'unseal-mercury', 'unseal-venus'].includes(m.id));
    expect(conquest.map(({ id, label, target }) => ({ id, label, target }))).toEqual([
      { id: 'first-conquest', label: 'First conquest', target: '≤1h' },
      { id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h' },
      { id: 'unseal-venus', label: '♀ unsealed', target: '6–9h' },
    ]);
  });

  it('reaches First conquest in a default run', () => {
    const report = runPace({ hours: 3, milestones: MILESTONES, strategies: STRATEGIES });
    // Cycle 1 runs on the empty hive; its tending places Sol on B and Luna on
    // A and targets (0,1). Diverting 0.252 qi/s, the 1 000 resistance is met
    // 3 968 s into the target's visible flow: 3 000 s in session 2 absorb 756,
    // and its breather (×2) the rest, so it is first seen after session 2.
    expect(report.reached.find((m) => m.id === 'first-conquest')).toEqual({
      id: 'first-conquest',
      label: 'First conquest',
      target: '≤1h',
      hours: 100 / 60,
    });
  });
});
