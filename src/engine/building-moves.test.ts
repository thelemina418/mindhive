import { describe, expect, it } from 'vitest';
import { advanceTo, allowance, apply, fortRecovery, goal, HEART, permits, returnReport, type GameState } from './engine';
import { acted, focusing } from './cadence.test-helper';
import { LILITH } from './ground.test-helper';

const MIN = 60_000;

/**
 * A fresh game after its first 50-minute session, ended at 50:00 and back in
 * tending with the report still open: a comb stands on -1,2 and a fort on 0,2,
 * spending all 3 of the allowance, with 13 359 honey. It holds every cell to depth 4.
 */
const tended = (): GameState => acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
const AT = 50 * MIN;

describe('moving a building (spec 04, Tending the buildings)', () => {
  it('moves a standing building to a free held cell at no cost', () => {
    const s = tended();
    expect(s.buildings).toEqual({ '-1,2': 'comb', '0,2': 'fort' });
    const moved = acted(s, { type: 'moveBuilding', from: '-1,2', to: '1,0', at: AT });
    expect(moved.buildings).toEqual({ '1,0': 'comb', '0,2': 'fort' });
    expect(moved.honey.eq(s.honey)).toBe(true);
    expect(allowance(moved)).toEqual({ used: 3, total: 3 });
    expect(moved.hive).toEqual(s.hive);
    expect(moved.buildPlan).toEqual(s.buildPlan);
  });

  it('moves a fort’s recovery with it', () => {
    const s = tended();
    expect(fortRecovery(LILITH, s.buildings, '1,-1')).toBe(1);
    const moved = acted(s, { type: 'moveBuilding', from: '0,2', to: '1,-1', at: AT });
    expect(fortRecovery(LILITH, moved.buildings, '1,-1')).toBe(4);
    // 2,-1 beside the new cell; 0,2 and -1,2 beside the old are no longer covered.
    expect(fortRecovery(LILITH, moved.buildings, '2,-1')).toBe(4);
    expect(fortRecovery(LILITH, moved.buildings, '0,2')).toBe(1);
    expect(fortRecovery(LILITH, moved.buildings, '-1,2')).toBe(1);
  });

  it('refuses the Heart, a cell with a building, Lilith’s ground, an empty cell and a move to itself', () => {
    const s = tended();
    const refused = (from: string, to: string) => permits(s, { type: 'moveBuilding', from, to });
    expect(refused('0,2', HEART)).toEqual({ refused: true });
    expect(refused('0,2', '-1,2')).toEqual({ refused: true });
    expect(refused('0,2', '5,0')).toEqual({ refused: true });
    expect(refused('1,0', '1,1')).toEqual({ refused: true });
    expect(refused('0,2', '0,2')).toEqual({ refused: true });
    expect(refused('0,2', 'nowhere')).toEqual({ refused: true });
    expect(apply(s, { type: 'moveBuilding', from: '0,2', to: HEART, at: AT })).toBe(s);
  });

  it('is not a deployment: the report counts none', () => {
    const s = tended();
    const moved = acted(s, { type: 'moveBuilding', from: '-1,2', to: '1,0', at: AT });
    expect(moved.hive.deployed).toEqual(s.hive.deployed);
    expect(returnReport(moved)).toEqual(returnReport(s));
  });

  it('meets the Goal once a comb is moved onto a deposit', () => {
    // A held deposit on 1,0, as the hive takes one later in play.
    const base = tended();
    const s = { ...base, map: { ...base.map, cells: { ...base.map.cells, '1,0': { ...base.map.cells['1,0']!, yield: 4 as const } } } };
    expect(goal(s)).toBe('Deploy a comb on a deposit');
    expect(goal(acted(s, { type: 'moveBuilding', from: '-1,2', to: '1,0', at: AT }))).toBe("Take Lilith's heart");
  });
});

describe('taking a building down (spec 04, Tending the buildings)', () => {
  it('frees its points and returns no honey', () => {
    const s = tended();
    const down = acted(s, { type: 'takeDown', cell: '0,2', at: AT });
    expect(down.buildings).toEqual({ '-1,2': 'comb' });
    expect(allowance(down)).toEqual({ used: 1, total: 3 });
    expect(down.honey.eq(s.honey)).toBe(true);
    expect(down.hive).toEqual(s.hive);
  });

  it('refuses a cell with no building', () => {
    const s = tended();
    expect(permits(s, { type: 'takeDown', cell: '1,0' })).toEqual({ refused: true });
    expect(apply(s, { type: 'takeDown', cell: '1,0', at: AT })).toBe(s);
  });

  it('lets the plan redeploy into the freed points in the next session', () => {
    // The plan's next kind, a comb, waits on points; with the fort down it deploys in the next session's first step.
    const s = acted(tended(), { type: 'dismiss', at: AT }, { type: 'takeDown', cell: '0,2', at: AT }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: AT });
    const next = advanceTo(s, AT + 1000);
    expect(next.hive.deployed.comb).toBeGreaterThan(s.hive.deployed.comb);
    expect(Object.values(next.buildings)).toContain('comb');
    expect(Object.keys(next.buildings)).not.toContain('0,2');
  });
});

describe('moving and taking down wait for tending (spec 04, Settled)', () => {
  it('are refused in focus and breathers', () => {
    const s = advanceTo(focusing(50), 50 * MIN - 1000);
    expect(s.buildings).toEqual({ '-1,2': 'comb', '0,2': 'fort' });
    expect(permits(s, { type: 'moveBuilding', from: '-1,2', to: '1,0' })).toEqual({ waits: 'focus' });
    expect(permits(s, { type: 'takeDown', cell: '0,2' })).toEqual({ waits: 'focus' });
    const breather = acted(tended(), { type: 'dismiss', at: AT }, { type: 'takeBreather', at: AT });
    expect(breather.session.mode).toBe('breather');
    expect(permits(breather, { type: 'moveBuilding', from: '-1,2', to: '1,0' })).toEqual({ waits: 'breather' });
    expect(permits(breather, { type: 'takeDown', cell: '0,2' })).toEqual({ waits: 'breather' });
  });
});
