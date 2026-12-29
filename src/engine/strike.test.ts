import { describe, expect, it } from 'vitest';
import { advance, depthOf, frontPlaces, initialState, shellOf, shellRecoveryOn, strikePlanOf, strikes, type CellLevels, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld, army, broodOf, propylaiaHold, STING } from './ground.test-helper';

/** A new game on Propylaia (seed 5) with `brood` bees, 40% of them soldiers from an armoury at level 1, up to the front's places, or as many as given. */
const propylaia = (brood: number, soldiers?: number): GameState => {
  const s = initialState(5);
  return army({ ...s, hive: { ...s.hive, ...broodOf(brood) } }, soldiers);
};

/** Each front cell's soldiers across its edges, as `cell: from n/places, …`, struck cells only. */
const edges = (s: GameState): string[] =>
  strikePlanOf(s)
    .front.filter((c) => c.strike > 0)
    .map((c) => `${c.key}: ${c.edges.map((e) => `${e.from} ${e.soldiers}/${e.places}`).join(', ')}`);

/** The cells `plan` strikes. */
const struck = (plan: ReturnType<typeof strikePlanOf>): string[] => plan.front.filter((c) => c.strike > 0).map((c) => c.key);

describe('the strike across edges (spec 09, Bees, Places)', () => {
  // A new game's front on Propylaia: 2,-2 (one edge, from 1,-1), 2,-1 (two, from 1,-1 and 1,0), 2,0 (one, from 1,0),
  // 1,1 (two, from 0,1 and 1,0) and 0,2 (one, from 0,1). Every held cell beside it is at level 0. Every
  // cell of the shell's recovers 0.25% of 1,000, 2.5 a second.

  it('gives each edge 4 places, each soldier striking for what its armoury gives it', () => {
    // 20 bees: 8 soldiers. Wide leads with the cell struck hardest with every edge full: 1,1 and 2,-1 (2 edges, 8.64), 1,1 by key.
    const s = propylaia(20);
    expect(edges(s)).toEqual(['1,1: 0,1 4/4, 1,0 4/4']);
    expect(strikes(s)['1,1']).toBeCloseTo(8 * STING, 9);
  });

  it('strikes ×1.16 a level of the held cell the soldier stands on, the highest cell’s edge filled first (spec 09, Cells)', () => {
    const s = { ...propylaia(20, 5), levels: { '1,0': { level: 7, work: 0 } } };
    expect(edges(s)).toEqual(['1,1: 1,0 4/4, 0,1 1/4']);
    expect(strikes(s)['1,1']).toBeCloseTo((4 * 1.16 ** 7 + 1) * STING, 9);
  });

  it('strikes a cell only if the soldiers given it beat its recovery: those left over crowd the first, at a quarter', () => {
    // 25 bees: 10 soldiers. 1,1 takes 8; the 2 left would strike 2,-1 at 2.16, under its 2.5, and every other cell
    // likewise, so they crowd 1,1, one to an edge.
    const s = propylaia(25);
    const plan = strikePlanOf(s);
    expect(edges(s)).toEqual(['1,1: 0,1 5/4, 1,0 5/4']);
    expect(strikes(s)['1,1']).toBeCloseTo(8.5 * STING, 9);
    expect([plan.places, plan.waiting]).toEqual([28, 0]);
  });

  it('waits at the Heart with no cell its soldiers together can beat', () => {
    const plan = strikePlanOf(propylaia(12, 2));
    expect([struck(plan), plan.waiting]).toEqual([[], 2]);
  });

  it('strikes nothing in a new game, which has no soldiers; 4 beat one cell’s recovery of 2.5 at 4.32 a second', () => {
    expect(strikes(initialState(5))).toEqual({});
    expect(strikes(propylaia(12, 4))).toEqual({ '1,1': expect.closeTo(4 * STING, 9) });
  });

  it('fills the front in the aim’s order, every edge its 4 places', () => {
    // 100 bees: 28 soldiers, the front's places.
    const s = propylaia(100);
    const plan = strikePlanOf(s);
    expect(Object.keys(strikes(s))).toEqual(['1,1', '2,-1', '0,2', '2,-2', '2,0']);
    expect(Object.values(strikes(s))).toEqual([8, 8, 4, 4, 4].map((n) => expect.closeTo(n * STING, 9)));
    expect([plan.lead, plan.waiting]).toEqual(['1,1', 0]);
  });

  it('crowds the soldiers past the front’s places onto the first cell of the aim’s order, the shell’s recovery as it is', () => {
    // 60 soldiers, 32 past the 28 places: 16 more at each of 1,1's two edges, doing a quarter.
    const s = propylaia(150, 60);
    expect(edges(s)[0]).toBe('1,1: 0,1 20/4, 1,0 20/4');
    expect(strikes(s)['1,1']).toBeCloseTo((8 + 32 / 4) * STING, 9);
    expect(strikePlanOf(s).waiting).toBe(0);
    expect(shellRecoveryOn(s, '1,1')).toBeCloseTo(0.0025 * propylaiaHold(2), 9);
  });
});

describe('the aim and the beeline (spec 04, Orders; The beeline)', () => {
  const lead = (s: GameState): string | null => strikePlanOf(s).lead;
  const aimed = (aim: 'heart' | 'deposits'): GameState => acted(propylaia(100), { type: 'setAim', aim, at: 0 });

  it('wide points at the cell struck hardest with every place taken, then the shallowest, then by key', () => {
    expect(lead(propylaia(100))).toBe('1,1');
  });

  it('heart points at the front cell nearest the shell’s heart along the ground', () => {
    // 2,0 is 5 from the shell's heart at 6,0, through the door and round the gap; every other front cell 6 or more.
    expect(lead(aimed('heart'))).toBe('2,0');
  });

  it('deposits, as written, points at the cell nearest a deposit of the shell’s less its yield ÷ 4, then as wide', () => {
    // 2,-2 and 2,-1 are each 1 from the shell's court's ×4 at 3,-2, less 1: 0. 2,-1 has two edges.
    expect(lead(aimed('deposits'))).toBe('2,-1');
  });

  it('with a beeline drawn, points first at its next cell', () => {
    const s = acted(propylaia(100), { type: 'setBeeline', beeline: ['0,2'], at: 0 });
    expect(lead(s)).toBe('0,2');
    expect(Object.keys(strikes(s))[0]).toBe('0,2');
  });

  it('takes a beeline only on the shell’s ground, and clears it when its last cell is taken', () => {
    const s = propylaia(12, 4);
    expect(() => acted(s, { type: 'setBeeline', beeline: ['1,0'], at: 0 })).toThrow();
    const marked = acted(s, { type: 'setBeeline', beeline: ['1,1'], at: 0 });
    const taken = advance({ ...marked, map: { ...marked.map, cells: { ...marked.map.cells, '1,1': { ...marked.map.cells['1,1']!, hold: marked.map.cells['1,1']!.hold.mul(0).add(1) } } } }, 1, 'focus');
    expect(taken.map.cells['1,1']!.side).toBe('hive');
    expect(taken.orders.beeline).toBeNull();
  });
});

describe('demons (spec 02, Demons)', () => {
  it('leaves one place at each edge into a Bael, the rest there crowding (#483), and counts that in the front’s places', () => {
    // Held by hand: 4,1 and 4,2, beside the Bael 5,1 and the plain 5,2.
    const s = alsoHeld(propylaia(12, 4), '4,1', '4,2');
    const places = Object.fromEntries(strikePlanOf(s).front.map((c) => [c.key, c.edges.map((e) => e.places)]));
    expect(places['5,1']).toEqual([1, 1]);
    expect(places['5,2']).toEqual([4]);
    expect(frontPlaces(s)).toBe(strikePlanOf(s).places);
    expect(frontPlaces(s)).toBe(4 * 7 + 2 * 1 + 4 * 4);
  });

  it('doubles the recovery of the shell’s cells beside a Buer while it stands, never its own', () => {
    const s = initialState(5);
    const [five, six] = [0.0025 * propylaiaHold(5), 0.0025 * propylaiaHold(6)];
    expect(shellRecoveryOn(s, '5,-1')).toBeCloseTo(2 * five, 9);
    expect(shellRecoveryOn(s, '6,0')).toBeCloseTo(2 * 1.5 * propylaiaHold(depthOf(shellOf(s), '6,0')) * 0.0025, 9);
    expect(shellRecoveryOn(s, '6,-1')).toBeCloseTo(six, 9);
    expect(shellRecoveryOn(alsoHeld(s, '6,-1'), '5,-1')).toBeCloseTo(five, 9);
  });
});

/** Propylaia's court held to its door, `3,0`, built up to `level`, with `soldiers` from an armoury at level 1: the shell's Malphas door cell `4,0` the whole front. */
function atTheDoor(level: number, soldiers: number): GameState {
  const s = alsoHeld(propylaia(12, soldiers), '2,-2', '3,-2', '2,-1', '2,0', '1,1', '0,2', '1,2', '3,0');
  const levels: CellLevels = level === 0 ? {} : { '3,0': { level, work: 0 } };
  // Its soldiers kept to as many, so the strike stays what it was.
  return acted({ ...s, levels }, { type: 'setWant', caste: 'soldiers', want: soldiers, at: 0 });
}

describe('the Malphas door (spec 06, As played: Its demons)', () => {
  // 4,0 holds 5,203 and recovers 13 a second. One edge into it, from the door.
  const full = propylaiaHold(4) * 3;
  const recovers = 0.0025 * full;

  it('stands against 3 soldiers on ground just taken: 3.24 a second', () => {
    const s = atTheDoor(0, 3);
    expect(strikes(s)).toEqual({});
    expect(advance(s, 299, 'focus').map.cells['4,0']!.hold.toNumber()).toBeCloseTo(full, 9);
  });

  it('falls to the same 3 once the door’s cell is built up, struck past what it recovers', () => {
    const s = atTheDoor(10, 3);
    const struck = 3 * STING * 1.16 ** 10;
    expect(strikes(s)['4,0']).toBeCloseTo(struck, 9);
    const seconds = Math.ceil((full - recovers) / (struck - recovers));
    expect(advance(s, seconds - 1, 'focus').map.cells['4,0']!.side).toBe('shell');
    expect(advance(s, seconds, 'focus').map.cells['4,0']!.side).toBe('hive');
  });
});
