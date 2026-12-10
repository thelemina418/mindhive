import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, bees, depthOf, hexDistance, initialState, ordersReadout, permits, strikes, TUNING, type Cell, type GameState, type Push } from './engine';
import { pushKey } from './front';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { crafted, LILITH, LILITH_HEART } from './ground.test-helper';

const MIN = 60_000;

/** `state` after a whole untimed session of `minutes`, begun at `at` (ms), ended and its report closed. */
function session(state: GameState, at: number, minutes: number): GameState {
  const begun = acted(advanceTo(state, at), { type: 'beginFocus', habit: 'h1', minutes: null, at });
  const end = at + minutes * MIN;
  // An untimed session ends by itself at 180 minutes.
  const played = advanceTo(begun, end);
  const ended = played.session.mode === 'focus' ? acted(played, { type: 'endFocus', at: end }) : played;
  return acted(ended, { type: 'dismiss', at: end });
}

describe('the caste mix (spec 04, Orders)', () => {
  it('gives chunk 03’s castes to within a bee with the default orders, through advanceTo', () => {
    let s = habited();
    for (let i = 0; i < 6; i++) {
      s = session(s, i * 200 * MIN, 180);
      const b = bees(s);
      // Chunk 03: soldiers the floor of 35% of the whole bees, workers the rest.
      expect(Math.abs(b.total - Math.floor(s.hive.brood))).toBeLessThanOrEqual(1);
      expect(Math.abs(b.soldiers - Math.floor(Math.floor(s.hive.brood) * 0.35))).toBeLessThanOrEqual(1);
      expect(Math.abs(b.workers - (Math.floor(s.hive.brood) - Math.floor(Math.floor(s.hive.brood) * 0.35)))).toBeLessThanOrEqual(1);
    }
  });

  it('reaches a raised share by hatching, and the bees already hatched keep their caste', () => {
    const start = habited();
    const before = bees(start);
    const raised = acted(start, { type: 'setCastes', soldiers: 60, at: 0 });
    // Set in tending: nothing is recast.
    expect(bees(raised)).toEqual(before);
    // An hour's hatching all goes to soldiers while they are short of 60%: the workers stay as they were.
    const hour = session(raised, 0, 60);
    expect(bees(hour).workers).toBe(before.workers);
    expect(bees(hour).soldiers).toBeGreaterThan(before.soldiers);
    // Played long enough, the hive reaches 60% and then hatches at it.
    let s = hour;
    for (let i = 1; i < 40; i++) s = session(s, i * 200 * MIN, 180);
    const b = bees(s);
    expect(b.workers).toBeGreaterThan(before.workers);
    expect(Math.abs(b.soldiers - Math.floor(b.total * 0.6))).toBeLessThanOrEqual(1);
  });

  it('refuses a share off its 5% steps or outside 0–100, or the share it already has', () => {
    const s = habited();
    for (const soldiers of [33, -5, 105, 2.5, Number.NaN]) expect(permits(s, { type: 'setCastes', soldiers })).toEqual({ refused: true });
    expect(permits(s, { type: 'setCastes', soldiers: 35 })).toEqual({ refused: true });
    expect(permits(s, { type: 'setCastes', soldiers: 0 })).toBe(true);
    expect(permits(s, { type: 'setCastes', soldiers: 100 })).toBe(true);
  });

  it('waits for the end of focus and of a breather', () => {
    expect(permits(focusing(25), { type: 'setCastes', soldiers: 50 })).toEqual({ waits: 'focus' });
    expect(permits(focusing(25), { type: 'setPush', push: 'heart' })).toEqual({ waits: 'focus' });
    // A 50-minute session banks a 10-minute breather.
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'takeBreather', at: 50 * MIN });
    expect(ended.session.mode).toBe('breather');
    expect(permits(ended, { type: 'setCastes', soldiers: 50 })).toEqual({ waits: 'breather' });
    expect(permits(ended, { type: 'setPush', push: 'heart' })).toEqual({ waits: 'breather' });
  });

  it('leaves a frozen hive exactly as it was through an hour of tending', () => {
    const s = acted(habited(), { type: 'setCastes', soldiers: 80, at: 0 }, { type: 'setPush', push: 'deposits', at: 0 });
    expect(advance(s, 3600, 'tending')).toBe(s);
    expect(apply(s, { type: 'setCastes', soldiers: 80, at: 0 })).toBe(s);
  });
});

/**
 * One crafted front: the hive holds its first ground and a line over the top
 * of Lilith's slit, 2,-1 to 7,-1, with 10,000 bees, so every front cell is
 * worth striking. The shell's only deposits are a ×8 at 0,3 (one cell past
 * the front cell 0,2) and a ×4 at 5,1 (one past 5,0 and 6,0).
 */
function craftedFront(push: Push): GameState {
  const cells: Record<string, Partial<Cell>> = {};
  for (const [key, cell] of Object.entries(initialState(5, 'lilith').map.cells)) if (cell.side === 'shell') cells[key] = { yield: 1 };
  for (const key of ['2,-1', '3,-2', '4,-2', '5,-2', '5,-1', '6,-1', '7,-1']) cells[key] = { side: 'hive', hold: D(100) };
  cells['0,3'] = { yield: 8 };
  cells['5,1'] = { yield: 4 };
  const s = crafted(cells, 10000);
  return push === 'wide' ? s : acted(s, { type: 'setPush', push, at: 0 });
}

/** The cell taking the strike's largest share. */
const first = (s: GameState): string => Object.entries(strikes(s)).sort((a, b) => b[1] - a[1])[0]![0];

describe('the push (spec 04, Orders)', () => {
  it('wide strikes the shallowest front cell first, ties by hold, then by key', () => {
    // Four depth-2 cells at full hold: "0,2" sorts first.
    expect(first(craftedFront('wide'))).toBe('0,2');
  });

  it('deposits strikes first the cell least by its distance to a shell deposit less the yield ÷ 4', () => {
    // 0,2: 1 from the ×8, less 2 = −1. 5,0 and 6,0: 1 from the ×4, less 1 = 0.
    expect(first(craftedFront('deposits'))).toBe('0,2');
  });

  it('heart strikes first the front cell nearest Lilith’s heart', () => {
    // Along the ground 7,0 is 8 cells from her heart at 10,2 (east along the spine, round the hook); every other front cell 9 or more.
    expect(first(craftedFront('heart'))).toBe('7,0');
  });

  it('counts the heart push along the ground, never across a gap', () => {
    // The barb at 9,1 is 2 cells from her heart straight, as 10,0 is, but its way runs back up the barb and round the hook: 6 to 10,0's 5.
    const key = pushKey(LILITH, initialState(5, 'lilith').map.cells, 'heart');
    expect([hexDistance('9,1', LILITH_HEART), hexDistance('10,0', LILITH_HEART)]).toEqual([2, 2]);
    expect([key('9,1'), key('10,0')]).toEqual([6, 5]);
  });

  it('keeps the shares: the three best take 60%, 25% and 15% of the strike', () => {
    const s = craftedFront('heart');
    const total = bees(s).soldiers * TUNING.strike.perSoldier;
    expect(Object.values(strikes(s)).sort((a, b) => b - a)).toEqual([0.6 * total, 0.25 * total, 0.15 * total]);
  });

  it('acts from the next played second: a heart push takes 7,0 before the shallowest cell', () => {
    const s = craftedFront('heart');
    const cells = { ...s.map.cells, '7,0': { ...s.map.cells['7,0']!, hold: D(1) }, '0,2': { ...s.map.cells['0,2']!, hold: D(1) } };
    const played = advance({ ...s, map: { ...s.map, cells } }, 1, 'focus');
    expect(played.map.cells['7,0']!.side).toBe('hive');
    // Struck by none of the three: it recovers.
    expect(played.map.cells['0,2']!.side).toBe('shell');
  });
});

/** The orders' readouts as the panel shows them, `name · value · effect`. */
const readouts = (s: GameState): string[] => {
  const r = ordersReadout(s);
  return [r.castes, r.push].map((x) => `${x.name} · ${x.value} · ${x.effect}`);
};

describe('the orders’ readouts (spec 04, Orders)', () => {
  it('reads a new game’s orders: 140 soldiers striking the shallowest ground', () => {
    expect(readouts(habited())).toEqual(['Soldiers · 35% · strike 140/s', 'Push · wide · striking depth 2']);
  });

  it('names the depth of the cell the push leads the strike to, and the strike per second now', () => {
    // 10,000 bees: 3,500 soldiers. The heart push leads to 7,0, at depth 9 along the ground (7 straight).
    const s = acted(craftedFront('heart'), { type: 'setCastes', soldiers: 50, at: 0 });
    expect(readouts(s)).toEqual(['Soldiers · 50% · strike 3\u2009500/s', 'Push · heart · striking depth 9']);
  });

  it('says so when nothing is struck', () => {
    // A deep front 2 soldiers could not hold (push.test.ts): every soldier guards.
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5, 'lilith').map.cells)) if (depthOf(LILITH, key) <= 10) cells[key] = { side: 'hive', hold: D(100) };
    expect(readouts(crafted(cells, 8))).toEqual(['Soldiers · 35% · strike 0/s', 'Push · wide · nothing to strike']);
  });
});
