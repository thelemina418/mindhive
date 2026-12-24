import { describe, expect, it } from 'vitest';
import { advance, initialState, perBee, room, shellRecoveryOn, strikePlanOf, strikes, type CellLevels, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld, broodOf } from './ground.test-helper';

/** A new game on Propylaia (seed 5) with `brood` bees, none kept as builders: 40% of them soldiers, up to what the front can use. */
const propylaia = (brood: number): GameState => {
  const s = initialState(5);
  return { ...s, hive: { ...s.hive, ...broodOf(brood) } };
};

/** Each front cell's soldiers across its edges, as `cell: from n/may, …`, struck cells only. */
const edges = (s: GameState): string[] =>
  strikePlanOf(s)
    .front.filter((c) => c.strike > 0)
    .map((c) => `${c.key}: ${c.edges.map((e) => `${e.from} ${e.soldiers}/${e.may}`).join(', ')}`);

describe('the strike across edges (spec 02, The tended hive, Each step 4)', () => {
  // A new game's front on Propylaia: 2,-2 (one edge, from 1,-1), 2,-1 (two, from 1,-1 and 1,0), 2,0 (one, from 1,0),
  // 1,1 (two, from 0,1 and 1,0) and 0,2 (one, from 0,1). Every held cell beside it is at depth 1, warmth 0.7. Every
  // cell of hers recovers 0.25% of 1,000, 2.5 a second.

  it('lets at most 4 soldiers strike across each edge, each at the warmth of the held cell it stands on', () => {
    // 20 bees: 8 soldiers. Wide leads with the cell struck hardest with every edge full: 1,1 and 2,-1 (2 edges, 5.6), 1,1 by key.
    const s = propylaia(20);
    expect(edges(s)).toEqual(['1,1: 0,1 4/4, 1,0 4/4']);
    expect(strikes(s)['1,1']).toBeCloseTo(8 * 0.7, 9);
  });

  it('strikes a cell only if the soldiers given it beat its recovery: the rest wait', () => {
    // 25 bees: 10 soldiers. 1,1 takes 8; the 2 left would strike 2,-1 at 1.4, under its 2.5, and every other cell
    // likewise: they wait.
    const plan = strikePlanOf(propylaia(25));
    expect(Object.keys(strikes(propylaia(25)))).toEqual(['1,1']);
    expect([plan.room, plan.waiting]).toEqual([28, 2]);
  });

  it('strikes a new game’s first ground with its 4 soldiers: 2.8 a second against a recovery of 2.5', () => {
    expect(strikes(initialState(5))).toEqual({ '1,1': expect.closeTo(2.8, 9) });
  });

  it('fills the front in the aim’s order, every edge its 4', () => {
    // 100 bees: 40 soldiers by the share, kept to the front's room of 28.
    const s = propylaia(100);
    const plan = strikePlanOf(s);
    expect(Object.keys(strikes(s))).toEqual(['1,1', '2,-1', '0,2', '2,-2', '2,0']);
    expect(Object.values(strikes(s)).map((x) => Math.round(x * 10) / 10)).toEqual([5.6, 5.6, 2.8, 2.8, 2.8]);
    expect([plan.lead, plan.waiting]).toEqual(['1,1', 0]);
  });

  it('leaves the soldiers past the front’s room waiting, her recovery as it is', () => {
    // The soldiers let past what the front can use and the share at 100%: 60 soldiers, 32 past the room of 28.
    const s = acted(propylaia(60), { type: 'setOnlyUsable', onlyUsable: false, at: 0 }, { type: 'setCastes', soldiers: 100, at: 0 });
    expect(strikePlanOf(s).waiting).toBe(32);
    expect(shellRecoveryOn(s, '1,1')).toBeCloseTo(2.5, 9);
  });
});

describe('the aim and the beeline (spec 04, The tended hive, Orders; The beeline)', () => {
  const lead = (s: GameState): string | null => strikePlanOf(s).lead;
  const aimed = (aim: 'heart' | 'deposits'): GameState => acted(propylaia(100), { type: 'setAim', aim, at: 0 });

  it('wide points at the cell struck hardest with every edge full, then the shallowest, then by key', () => {
    expect(lead(propylaia(100))).toBe('1,1');
  });

  it('heart points at the front cell nearest her heart along the ground', () => {
    // 2,0 is 5 from her heart at 6,0, through the door and round the gap; every other front cell 6 or more.
    expect(lead(aimed('heart'))).toBe('2,0');
  });

  it('deposits, as written, points at the cell nearest a deposit of hers less its yield ÷ 4, then as wide', () => {
    // 2,-2 and 2,-1 are each 1 from her court's ×4 at 3,-2, less 1: 0. 2,-1 has two edges.
    expect(lead(aimed('deposits'))).toBe('2,-1');
  });

  it('with a beeline drawn, points first at its next cell', () => {
    const s = acted(propylaia(100), { type: 'setBeeline', beeline: ['0,2'], at: 0 });
    expect(lead(s)).toBe('0,2');
    expect(Object.keys(strikes(s))[0]).toBe('0,2');
  });

  it('takes a beeline only on her ground, and clears it when its last cell is taken', () => {
    const s = initialState(5);
    expect(() => acted(s, { type: 'setBeeline', beeline: ['1,0'], at: 0 })).toThrow();
    const marked = acted(s, { type: 'setBeeline', beeline: ['1,1'], at: 0 });
    const taken = advance({ ...marked, map: { ...marked.map, cells: { ...marked.map.cells, '1,1': { ...marked.map.cells['1,1']!, hold: marked.map.cells['1,1']!.hold.mul(0).add(1) } } } }, 1, 'focus');
    expect(taken.map.cells['1,1']!.side).toBe('hive');
    expect(taken.orders.beeline).toBeNull();
  });
});

describe('demons (spec 02, Demons)', () => {
  it('lets only 2 soldiers strike across each edge into a close cell, and counts that in the soldiers’ room', () => {
    // Held by hand: 4,1 and 4,2, beside the close cell 5,1 and the plain 5,2.
    const s = alsoHeld(propylaia(12), '4,1', '4,2');
    const mays = Object.fromEntries(strikePlanOf(s).front.map((c) => [c.key, c.edges.map((e) => e.may)]));
    expect(mays['5,1']).toEqual([2, 2]);
    expect(mays['5,2']).toEqual([4]);
    expect(room(s).soldiers).toBe(strikePlanOf(s).room);
    expect(room(s).soldiers).toBe(4 * 7 + 2 * 2 + 4 * 4);
  });

  it('doubles the recovery of her cells beside a Buer while it stands, never its own', () => {
    const s = initialState(5);
    expect(shellRecoveryOn(s, '5,-1')).toBeCloseTo(5, 9);
    expect(shellRecoveryOn(s, '6,0')).toBeCloseTo(10, 9);
    expect(shellRecoveryOn(s, '6,-1')).toBeCloseTo(2.5, 9);
    expect(shellRecoveryOn(alsoHeld(s, '6,-1'), '5,-1')).toBeCloseTo(2.5, 9);
  });
});

/** Propylaia's court held to her door, `3,0`, the way to it (`1,0`, `2,0`, `3,0`) built up to `level`, with `brood` bees: her Malphas door cell `4,0` the whole front. */
function atTheDoor(level: number, brood: number): GameState {
  const court = ['2,-2', '3,-2', '2,-1', '2,0', '1,1', '0,2', '1,2', '3,0'];
  const s = alsoHeld(propylaia(brood), ...court);
  const levels: CellLevels = level === 0 ? {} : Object.fromEntries(['1,0', '2,0', '3,0'].map((k) => [k, { level, work: 0 }]));
  return { ...s, levels };
}

describe('the Malphas door (spec 06, As played: Her demons)', () => {
  // 4,0 holds 1,500 and recovers 3.75 a second. One edge into it, from the door: 4 soldiers at the door's warmth,
  // 0.97³ ≈ 0.9127 built up to level 3, strike 3.65; 0.7³ ≈ 0.343 cold, 1.37.

  it('stalls a hive that arrives cold', () => {
    // 35 bees: 14 soldiers by the share, kept to the room's 4.
    const s = atTheDoor(0, 35);
    expect(strikes(s)).toEqual({});
    // Until its first bee hatches (300 s), none builds the way up.
    expect(advance(s, 299, 'focus').map.cells['4,0']!.hold.toNumber()).toBe(1500);
  });

  it('stalls a warm hive with no stingers bought: 3.65 against 3.75', () => {
    // 10 bees: 4 soldiers; the bees hatched in 20 minutes join the builders.
    const s = atTheDoor(3, 10);
    expect(strikes(s)).toEqual({});
    const later = advance(s, 1200, 'focus');
    expect(later.map.cells['4,0']!.side).toBe('shell');
    expect(later.map.cells['4,0']!.hold.toNumber()).toBe(1500);
  });

  it('falls to the same hive with stingers bought: struck past what it recovers', () => {
    const s = atTheDoor(3, 35);
    const strong = { ...s, strength: { ...s.strength, levels: { ...s.strength.levels, stingers: 10 } } };
    const struck = 4 * 0.97 ** 3 * perBee(s, 'stingers', 10);
    expect(strikes(strong)['4,0']).toBeCloseTo(struck, 9);
    const seconds = Math.ceil((1500 - 3.75) / (struck - 3.75));
    expect(advance(strong, seconds - 1, 'focus').map.cells['4,0']!.side).toBe('shell');
    expect(advance(strong, seconds, 'focus').map.cells['4,0']!.side).toBe('hive');
  });
});
