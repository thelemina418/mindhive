import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, byRally, grimoireEntries, HEART, initialState, nearestRally, ordersReadout, permits, strikes, type Cell, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { crafted } from './ground.test-helper';

const MIN = 60_000;

/**
 * One crafted front: the hive holds its first ground and a line east to 4,0,
 * with 10,000 bees, so every front cell is worth striking, and the shell has
 * no deposits.
 */
function craftedFront(): GameState {
  const cells: Record<string, Partial<Cell>> = {};
  for (const [key, cell] of Object.entries(initialState(5).map.cells)) if (cell.side === 'shell') cells[key] = { yield: 1 };
  for (const key of ['2,0', '3,0', '4,0']) cells[key] = { side: 'hive', hold: D(100) };
  return crafted(cells, 10000);
}

/** The cell taking the strike's largest share. */
const first = (s: GameState): string => Object.entries(strikes(s)).sort((a, b) => b[1] - a[1])[0]![0];

describe('the rally marker’s pull (spec 04, Orders)', () => {
  it('with no marker, the push alone ranks the strike: wide takes the shallowest cell first', () => {
    expect(first(craftedFront())).toBe('-1,2');
  });

  it('pulls the strike toward the marker: 2.5 × the distance to it is added to the push’s key', () => {
    // 5,0: depth 5 + 2.5 × 1 = 7.5. -1,2: depth 2 + 2.5 × 7 = 19.5. 5,-1 and 4,1: depth 5 + 2.5 × 2 = 10.
    const s = acted(craftedFront(), { type: 'setRally', rally: '6,0', at: 0 });
    expect(first(s)).toBe('5,0');
    expect(Object.keys(strikes(s)).sort()).toEqual(['4,1', '5,-1', '5,0']);
  });

  it('acts in play from the next played second: the struck cell near the marker falls first', () => {
    const s = acted(craftedFront(), { type: 'setRally', rally: '6,0', at: 0 });
    const cells = { ...s.map.cells, '5,0': { ...s.map.cells['5,0']!, hold: D(1) }, '-1,2': { ...s.map.cells['-1,2']!, hold: D(1) } };
    const played = advance({ ...s, map: { ...s.map, cells } }, 1, 'focus');
    expect(played.map.cells['5,0']!.side).toBe('hive');
    expect(played.map.cells['-1,2']!.side).toBe('shell');
  });
});

/** The rally readout as the panel shows it, `name · value · effect`. */
const readout = (s: GameState): string => {
  const r = ordersReadout(s).rally;
  return [r.name, r.value, r.effect].filter((x) => x !== null).join(' · ');
};

describe('the rally readout (spec 04, Orders)', () => {
  it('reads none with no marker', () => {
    expect(readout(habited())).toBe('Rally · none');
  });

  it('names the marker’s depth and the front cells within 2 of it', () => {
    // 6,0 is at depth 6; 5,0 is 1 from it, 5,-1 and 4,1 are 2, every other front cell 3 or more.
    expect(readout(acted(craftedFront(), { type: 'setRally', rally: '6,0', at: 0 }))).toBe('Rally · depth 6 · 3 front cells near');
    // From 7,0 only 5,0 is within 2.
    expect(readout(acted(craftedFront(), { type: 'setRally', rally: '7,0', at: 0 }))).toBe('Rally · depth 7 · 1 front cell near');
  });
});

const listed = (s: GameState): boolean => grimoireEntries(s).some((e) => e.concept === 'Rally marker');

describe('the Grimoire’s Rally marker entry (spec 04, Grimoire)', () => {
  it('appears once a marker is first set, and stays once it is cleared', () => {
    const s = habited();
    expect(listed(s)).toBe(false);
    const set = acted(s, { type: 'setRally', rally: '3,1', at: 0 });
    expect(listed(set)).toBe(true);
    const cleared = acted(set, { type: 'setRally', rally: null, at: 0 });
    expect(listed(advance(cleared, 60, 'focus'))).toBe(true);
  });
});

describe('the deployment tie-break (spec 04, Buildings)', () => {
  it('prefers, among equally ranked cells, the one nearest the marker', () => {
    // From 3,0: 2,0 is 1 away, 1,1 is 2, 0,1 is 3.
    expect(nearestRally(['0,1', '1,1', '2,0'], '3,0')).toBe('2,0');
    expect(['0,1', '2,0', '1,1'].sort(byRally('3,0'))).toEqual(['2,0', '1,1', '0,1']);
  });

  it('breaks a tie in distance, or no marker at all, by key', () => {
    // 1,0 and 0,1 are both 1 from the Heart: "0,1" sorts first.
    expect(nearestRally(['1,0', '0,1'], HEART)).toBe('0,1');
    expect(nearestRally(['2,0', '1,1', '0,1'], null)).toBe('0,1');
  });

  it('gives nothing with no candidate', () => {
    expect(nearestRally([], '3,0')).toBeNull();
  });
});

describe('setRally (spec 04, Orders)', () => {
  it('sets, moves and clears the marker in tending', () => {
    const set = acted(habited(), { type: 'setRally', rally: '3,1', at: 0 });
    expect(set.orders.rally).toBe('3,1');
    const moved = acted(set, { type: 'setRally', rally: HEART, at: 0 });
    expect(moved.orders.rally).toBe(HEART);
    expect(acted(moved, { type: 'setRally', rally: null, at: 0 }).orders.rally).toBeNull();
  });

  it('is refused when it changes nothing, or names no cell of the map', () => {
    const s = habited();
    expect(permits(s, { type: 'setRally', rally: null })).toEqual({ refused: true });
    expect(permits(s, { type: 'setRally', rally: '99,99' })).toEqual({ refused: true });
    const set = acted(s, { type: 'setRally', rally: '3,1', at: 0 });
    expect(permits(set, { type: 'setRally', rally: '3,1' })).toEqual({ refused: true });
    expect(apply(set, { type: 'setRally', rally: '3,1', at: 0 })).toBe(set);
  });

  it('waits for the end of focus and of a breather', () => {
    expect(permits(focusing(25), { type: 'setRally', rally: '3,1' })).toEqual({ waits: 'focus' });
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'takeBreather', at: 50 * MIN });
    expect(permits(ended, { type: 'setRally', rally: '3,1' })).toEqual({ waits: 'breather' });
  });
});
