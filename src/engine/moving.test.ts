import { describe, expect, it } from 'vitest';
import { advanceTo, allowance, apply, goal, HEART, permits, returnReport, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { focusingPlaced } from './saved.test-helper';

const MIN = 60_000;

/** A fresh game's first 50-minute session with a comb on 0,1, standing at once on its first point. */
const focusing = (): GameState => focusingPlaced(habited(), [['comb', '0,1']], 50);

const AT = 50 * MIN;

/**
 * That game ended at 50:00 and back in tending with the report still open, a
 * point bought and a lodge placed on 1,0: the comb and the lodge spend both
 * points of the allowance. It holds the Heart's ring alone: a new game stalls on Lilith (#340).
 */
const tended = (): GameState => acted(advanceTo(focusing(), AT), { type: 'endFocus', at: AT }, { type: 'buyPoint', at: AT }, { type: 'place', kind: 'lodge', cell: '1,0', at: AT });

describe('moving a building (spec 04, The tended hive, The allowance, placement and sites)', () => {
  it('moves a standing building to a free held cell at no cost', () => {
    const s = tended();
    expect(s.buildings).toEqual({ '0,1': 'comb', '1,0': 'lodge' });
    const moved = acted(s, { type: 'moveBuilding', from: '0,1', to: '1,-1', at: AT });
    expect(moved.buildings).toEqual({ '1,-1': 'comb', '1,0': 'lodge' });
    expect(moved.honey.eq(s.honey)).toBe(true);
    expect(allowance(moved)).toEqual({ used: 2, total: 2 });
    expect(moved.hive).toEqual(s.hive);
    expect(moved.sites).toEqual({});
  });

  it('refuses the Heart, a cell with a building, Lilith’s ground, an empty cell and a move to itself', () => {
    const s = tended();
    const refused = (from: string, to: string) => permits(s, { type: 'moveBuilding', from, to });
    expect(refused('1,0', HEART)).toEqual({ refused: true });
    expect(refused('1,0', '0,1')).toEqual({ refused: true });
    expect(refused('1,0', '9,0')).toEqual({ refused: true });
    expect(refused('1,-1', '1,1')).toEqual({ refused: true });
    expect(refused('1,0', '1,0')).toEqual({ refused: true });
    expect(refused('1,0', 'nowhere')).toEqual({ refused: true });
    expect(apply(s, { type: 'moveBuilding', from: '1,0', to: HEART, at: AT })).toBe(s);
  });

  it('is not a deployment: the report counts none', () => {
    const s = tended();
    const moved = acted(s, { type: 'moveBuilding', from: '0,1', to: '1,-1', at: AT });
    expect(moved.hive.deployed).toEqual(s.hive.deployed);
    expect(returnReport(moved)).toEqual(returnReport(s));
  });

  it('meets the Goal once a comb is moved onto a deposit', () => {
    // A held deposit on 1,-1, as the hive takes one later in play.
    const base = tended();
    const s = { ...base, map: { ...base.map, cells: { ...base.map.cells, '1,-1': { ...base.map.cells['1,-1']!, yield: 4 as const } } } };
    expect(goal(s)).toBe('Place a comb on a deposit');
    expect(goal(acted(s, { type: 'moveBuilding', from: '0,1', to: '1,-1', at: AT }))).toBe("Take Lilith's heart");
  });
});

describe('taking a building down (spec 04, The tended hive, The allowance, placement and sites)', () => {
  it('frees its points and returns no honey', () => {
    const s = tended();
    const down = acted(s, { type: 'takeDown', cell: '1,0', at: AT });
    expect(down.buildings).toEqual({ '0,1': 'comb' });
    expect(allowance(down)).toEqual({ used: 1, total: 2 });
    expect(down.honey.eq(s.honey)).toBe(true);
    expect(down.hive).toEqual(s.hive);
  });

  it('refuses a cell with no building', () => {
    const s = tended();
    expect(permits(s, { type: 'takeDown', cell: '1,-1' })).toEqual({ refused: true });
    expect(apply(s, { type: 'takeDown', cell: '1,-1', at: AT })).toBe(s);
  });

  it('frees its point for the next placement', () => {
    const s = tended();
    expect(permits(s, { type: 'place', kind: 'armoury', cell: '1,-1' })).toEqual({ refused: true });
    const placed = acted(s, { type: 'takeDown', cell: '1,0', at: AT }, { type: 'place', kind: 'armoury', cell: '1,-1', at: AT });
    expect(placed.buildings).toEqual({ '0,1': 'comb', '1,-1': 'armoury' });
  });
});

describe('placing, moving and taking down wait for tending (spec 04, Settled)', () => {
  it('are refused in focus and breathers', () => {
    const s = advanceTo(focusing(), 50 * MIN - 1000);
    expect(s.buildings).toEqual({ '0,1': 'comb' });
    expect(permits(s, { type: 'moveBuilding', from: '0,1', to: '1,-1' })).toEqual({ waits: 'focus' });
    expect(permits(s, { type: 'takeDown', cell: '0,1' })).toEqual({ waits: 'focus' });
    const breather = acted(tended(), { type: 'dismiss', at: AT }, { type: 'takeDown', cell: '1,0', at: AT }, { type: 'takeBreather', at: AT });
    expect(breather.session.mode).toBe('breather');
    expect(permits(breather, { type: 'moveBuilding', from: '0,1', to: '1,-1' })).toEqual({ waits: 'breather' });
    expect(permits(breather, { type: 'takeDown', cell: '0,1' })).toEqual({ waits: 'breather' });
    expect(permits(breather, { type: 'place', kind: 'comb', cell: '1,-1' })).toEqual({ waits: 'breather' });
  });
});
