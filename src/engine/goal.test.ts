import { describe, expect, it } from 'vitest';
import { apply, goal, goalHint, keyOf, ROUTES_ENTRY, GOAL_SANCTUMS, GOALS, initialState, type Action, type GameState, type Hex } from './engine';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('goal', () => {
  it('names placing Sol where its qi reaches the Heart, on the opening hive', () => {
    expect(goal(initialState())).toBe('Place Sol where its qi reaches the Heart');
  });

  it('moves on to routing Sol through ☽ once Sol on A has a route', () => {
    expect(goal(run(initialState(), place('Sol', A)))).toBe('Route Sol’s qi through ☽');
  });

  it('keeps routing Sol through ☽ while Luna merely borders the Heart beside a Sol on A', () => {
    const SE: Hex = { q: 0, r: 1 };
    const start = initialState();
    const opened: GameState = { ...start, hive: { ...start.hive, cells: { ...start.hive.cells, [keyOf(SE)]: { kind: 'open' } } } };
    const s = run(opened, place('Sol', A), place('Luna', SE));
    expect(s.hive.contents[keyOf(SE)]).toMatchObject({ variety: 'Luna' });
    expect(goal(s)).toBe('Route Sol’s qi through ☽');
  });

  it('moves on to conquering the shell beside the Heart once a Sol’s route passes Luna', () => {
    expect(goal(run(initialState(), place('Sol', B), place('Luna', A)))).toBe('Conquer the shell beside the Heart');
  });

  it('keeps the first Goal while Sol is stranded on B', () => {
    expect(goal(run(initialState(), place('Sol', B)))).toBe('Place Sol where its qi reaches the Heart');
  });

  it('moves on once Luna on A gives a stranded Sol on B its route', () => {
    expect(goal(run(initialState(), place('Sol', B), place('Luna', A)))).not.toBe('Place Sol where its qi reaches the Heart');
  });

  it('brings the first Goal back when the routed Sol is removed', () => {
    const s = run(initialState(), place('Sol', A), { type: 'remove', cell: A, at: 0 });
    expect(goal(s)).toBe('Place Sol where its qi reaches the Heart');
  });
});

describe('goalHint', () => {
  it('points routing Sol through ☽ to the Grimoire’s Routes entry', () => {
    expect(goalHint(run(initialState(), place('Sol', A)))).toBe(ROUTES_ENTRY);
  });

  it('points to no entry once the Goal has moved on', () => {
    expect(goalHint(run(initialState(), place('Sol', B), place('Luna', A)))).toBeNull();
  });
});

describe('GOAL_SANCTUMS', () => {
  it('names the sanctums in the order the arcs’ Goal lines reach them', () => {
    const SYMBOL = { Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄' } as const;
    const named = [...GOALS.Nigredo, ...GOALS.Albedo].map((g) => g.text).filter((t) => t.startsWith('Reach the'));
    expect(GOAL_SANCTUMS.map((p) => `Reach the ${SYMBOL[p as keyof typeof SYMBOL]} sanctum`)).toEqual(named);
  });
});
