import { describe, expect, it } from 'vitest';
import { advance, buildingsReadout, copyPrice, kitCost, levelNeed, nextLevelCost, propolis, permits, room, shellById, TOP_LEVEL, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { placed } from './saved.test-helper';

/** `state` with `n` measures of propolis bought, set by hand: the honey to buy them is beside the point. */
const withPropolis = (state: GameState, n: number): GameState => ({ ...state, strength: { ...state.strength, propolis: n } });

/** `state` with the building on each `[cell, level]` at that level, set by hand: hours of build-up play reaches only slowly. */
const atLevels = (state: GameState, ...at: readonly (readonly [string, number])[]): GameState => ({
  ...state,
  buildingLevels: { ...state.buildingLevels, ...Object.fromEntries(at.map(([cell, level]) => [cell, { level, work: 0 }])) },
});

/** `state` with each cell of `keys` built up to `level`, set by hand. */
const cellsAt = (state: GameState, level: number, ...keys: string[]): GameState => ({
  ...state,
  levels: { ...state.levels, ...Object.fromEntries(keys.map((k) => [k, { level, work: 0 }])) },
});

const order = (cell: string) => ({ type: 'orderLevel' as const, cell });

describe('levels 4 and 5 (spec 04, Late buildings)', () => {
  it('lets every kind with levels be built up to level 5, by 2,700 and 8,100 builder-seconds and 9,600 and 38,400 honey', () => {
    const lilith = shellById('lilith');
    expect(nextLevelCost('nursery', 3, lilith)).toEqual({ work: 2700, honey: 9600 });
    expect(nextLevelCost('chandlery', 4, lilith)).toEqual({ work: 8100, honey: 38400 });
    expect(nextLevelCost('armoury', 5, lilith)).toBeNull();
    expect(nextLevelCost('nectary', 1, lilith)).toBeNull();
  });

  it('takes the shell’s prices at levels 4 and 5, and levels 2 and 3 the same on every shell (spec 04, × the shell’s prices)', () => {
    // Samael's prices are 1.35² = 1.8225 Lilith's: 9,600 × 1.8225 = 17,496, 38,400 × 1.8225 = 69,984. The work is no price.
    const samael = shellById('samael');
    expect(nextLevelCost('nursery', 3, samael)).toEqual({ work: 2700, honey: 17496 });
    expect(nextLevelCost('lodge', 4, samael)).toEqual({ work: 8100, honey: 69984 });
    expect(nextLevelCost('nursery', 1, samael)).toEqual({ work: 300, honey: 600 });
    expect(nextLevelCost('nursery', 2, samael)).toEqual({ work: 900, honey: 2400 });
  });

  it('gives at level 4 and 5 what the kind’s levels give, by the same step', () => {
    const s = atLevels(placed(withPropolis(habited(), 2), [['nursery', '1,0'], ['lodge', '0,1']]), ['1,0', 5], ['0,1', 4]);
    expect(room(s).nurses).toBe(15);
    expect(room(s).builders).toBe(4 + 16);
  });

  it('refuses level 4 until the building’s cell is at its top level, and says so', () => {
    const s = cellsAt(atLevels(placed(habited(), [['nursery', '1,0']]), ['1,0', 3]), TOP_LEVEL - 1, '1,0');
    expect(permits(s, order('1,0'))).toEqual({ refused: true });
    expect(levelNeed(s, '1,0')).toEqual({ level: 4, need: 'needs its cell at level 3' });
    const met = cellsAt(s, TOP_LEVEL, '1,0');
    expect(permits(met, order('1,0'))).not.toEqual({ refused: true });
    expect(levelNeed(met, '1,0')).toBeNull();
  });

  it('counts the entries already ordered: level 4 asks its need when it would be the next entry', () => {
    const s = cellsAt(atLevels(placed(habited(), [['nursery', '1,0']]), ['1,0', 2]), 1, '1,0');
    const ordered = acted(s, { ...order('1,0'), at: 0 });
    expect(permits(ordered, order('1,0'))).toEqual({ refused: true });
    expect(levelNeed(ordered, '1,0')).toEqual({ level: 4, need: 'needs its cell at level 3' });
  });

  it('refuses level 5 until a building of another kind at level 3 or more stands beside it', () => {
    const base = cellsAt(placed(withPropolis(habited(), 2), [['nursery', '1,0'], ['armoury', '1,-1']]), TOP_LEVEL, '1,0');
    const low = atLevels(base, ['1,0', 4], ['1,-1', 2]);
    expect(permits(low, order('1,0'))).toEqual({ refused: true });
    expect(levelNeed(low, '1,0')).toEqual({ level: 5, need: 'needs a building of another kind at level 3 beside it' });
    expect(permits(atLevels(low, ['1,-1', 3]), order('1,0'))).not.toEqual({ refused: true });
    // Another nursery is no other kind.
    const same = atLevels(cellsAt(placed(withPropolis(habited(), 2), [['nursery', '1,0'], ['nursery', '1,-1']]), TOP_LEVEL, '1,0'), ['1,0', 4], ['1,-1', 5]);
    expect(permits(same, order('1,0'))).toEqual({ refused: true });
  });

  it('refuses any entry past level 5', () => {
    const s = atLevels(placed(habited(), [['nursery', '1,0']]), ['1,0', 5]);
    expect(permits(s, order('1,0'))).toEqual({ refused: true });
    expect(levelNeed(s, '1,0')).toBeNull();
  });

  it('passes over an entry whose need has gone, and builds the next', () => {
    // Level 5 ordered beside a level-3 armoury, which is then taken down: the builders go to the lodge's entry instead.
    const base = cellsAt(placed(withPropolis(habited(), 3), [['nursery', '1,0'], ['armoury', '1,-1'], ['lodge', '0,1']]), TOP_LEVEL, '1,0');
    const ordered = acted(atLevels(base, ['1,0', 4], ['1,-1', 3]), { ...order('1,0'), at: 0 }, { ...order('0,1'), at: 0 });
    const moved = acted({ ...ordered, honey: ordered.honey.add(1e6) }, { type: 'takeDown', cell: '1,-1', at: 0 });
    expect(levelNeed(moved, '1,0')).toEqual({ level: 5, need: 'needs a building of another kind at level 3 beside it' });
    const played = advance(acted(moved, { type: 'beginFocus', habit: 'h1', minutes: 60, at: 0 }), 400, 'focus');
    expect(played.buildingLevels['0,1']?.level).toBe(2);
    expect(played.buildingLevels['1,0']).toEqual({ level: 4, work: 0 });
    expect(played.orders.buildUp).toEqual(['1,0']);
  });
});

describe('dearer copies (spec 04, Late buildings)', () => {
  it('costs the kind’s propolis for the first two copies, and one more for each copy after', () => {
    let s = withPropolis(habited(), 20);
    const prices: number[] = [];
    for (const cell of ['1,0', '0,1', '1,-1', '2,0', '2,-1']) {
      prices.push(copyPrice(s, 'armoury'));
      s = placed(s, [['armoury', cell]]);
    }
    expect(prices).toEqual([1, 1, 2, 3, 4]);
    expect(propolis(s).used).toBe(11);
    expect(buildingsReadout(s).kinds.find((k) => k.kind === 'armoury')!.propolis).toBe('5 propolis');
    // Another kind starts again at its own.
    expect(copyPrice(s, 'nursery')).toBe(1);
  });

  it('refuses a copy whose price the free propolis won’t cover', () => {
    const s = placed(withPropolis(habited(), 2), [['armoury', '1,0'], ['armoury', '0,1']]);
    expect(propolis(s)).toEqual({ used: 2, total: 3 });
    expect(permits(s, { type: 'place', kind: 'armoury', cell: '1,-1' })).toEqual({ refused: true });
    expect(permits(s, { type: 'place', kind: 'nursery', cell: '1,-1' })).not.toEqual({ refused: true });
  });

  it('frees a copy’s propolis when it comes down, and the copies left keep what they were placed for', () => {
    const s = placed(withPropolis(habited(), 20), [['armoury', '1,0'], ['armoury', '0,1'], ['armoury', '1,-1'], ['armoury', '2,0']]);
    expect(propolis(s).used).toBe(7);
    const down = acted(s, { type: 'takeDown', cell: '1,0', at: 0 });
    expect(propolis(down).used).toBe(6);
    // Three stand, so the next is the fourth copy again.
    expect(copyPrice(down, 'armoury')).toBe(3);
    const moved = acted(down, { type: 'moveBuilding', from: '2,0', to: '1,1', at: 0 });
    expect(propolis(moved).used).toBe(6);
  });
});

describe('dearer copies in the kit (spec 04, Late buildings; spec 06, The kit)', () => {
  it('prices a kit’s third copy of a kind as the third copy placed', () => {
    expect(kitCost(['armoury', 'armoury', 'nursery'])).toBe(3);
    expect(kitCost(['armoury', 'armoury', 'armoury'])).toBe(4);
  });
});
