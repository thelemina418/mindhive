import { describe, expect, it } from 'vitest';
import { acted, focusing, hiddenAt } from '../engine/cadence.test-helper';
import { advanceTo, DEFAULT_ORDERS, DEFAULT_PLAN, deploySite, isSession, type GameState } from '../engine/engine';
import { backToTending, MILESTONES, runPace } from './run';

const MIN = 60 * 1000;

describe('the plain player plays the cadence (spec 03, Pace runner)', () => {
  const report = runPace(2.5);

  it('makes its ☉ and ☽ habits and works them in turn, starting with ☉', () => {
    expect(report.state.habits.map((h) => [h.name, h.planet])).toEqual([
      ['Writing', 'Sun'],
      ['Reading', 'Moon'],
    ]);
    expect(report.state.history.filter(isSession).map((e) => e.habit)).toEqual(['h1', 'h2', 'h1']);
  });

  it('reports the ground held at each whole credited hour, from the Heart’s four cells at 0', () => {
    expect(report.ground).toHaveLength(3);
    expect(report.ground[0]).toBe(4);
    // Ground is taken in the first hour (first ground at 4:57), so the hive holds more by 1:00:00.
    expect(report.ground[1]).toBeGreaterThan(4);
  });
});

describe('the plain player’s way back to tending', () => {
  it('answers an owed honesty report Working, then closes the return report with Tend', () => {
    const owed = acted(advanceTo(hiddenAt(focusing(25), MIN), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });
    const s = backToTending(owed, 40 * MIN);
    expect(s.honesty).toBeNull();
    expect(s.report).toBeNull();
    expect(s.credited).toBe(2400);
  });

  it('closes the return report with Tend when no honesty report is owed', () => {
    const ended = acted(advanceTo(focusing(25), 25 * MIN), { type: 'endFocus', at: 25 * MIN });
    const s = backToTending(ended, 25 * MIN);
    expect(s.report).toBeNull();
    expect(s.credited).toBe(1500);
  });
});

describe('the plain player builds (spec 04, Pace runner)', () => {
  const report = runPace(2.5);
  const without = (s: GameState, key: string): GameState => ({ ...s, buildings: Object.fromEntries(Object.entries(s.buildings).filter(([k]) => k !== key)) });

  it('keeps default orders and the default plan', () => {
    expect(report.state.orders).toEqual(DEFAULT_ORDERS);
    expect(report.state.buildPlan.kinds).toEqual(DEFAULT_PLAN.kinds);
  });

  it('times its first deployment and its first deposit taken against the first session', () => {
    expect(MILESTONES.map((m) => [m.id, m.label, m.target]).slice(2)).toEqual([
      ['first-deployment', 'First deployment', 'within the first session'],
      ['first-deposit', 'First deposit taken', 'within the first session'],
    ]);
    // The plan's first comb costs 150 honey, paid within minutes.
    expect(report.reached.find((m) => m.id === 'first-deployment')!.hours * 60).toBeLessThan(50);
  });

  it('leaves its fort, after tending, on the cell `deploySite` gives a fort once that fort is taken away', () => {
    const fort = Object.keys(report.state.buildings).find((k) => report.state.buildings[k] === 'fort');
    expect(fort).toBeDefined();
    expect(deploySite(without(report.state, fort!), 'fort')).toBe(fort);
  });

  it('counts, for each credited hour, the tendings in which its move changed the fort’s cell', () => {
    expect(report.fortMoves).toHaveLength(3);
    expect(report.fortMoves.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
  });
});
