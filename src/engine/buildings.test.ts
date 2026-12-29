/** Raising buildings (spec 09, Buildings; ADR 0036): the price of a level, and that they are the Heart's and take no cell. */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, BUILDING_KINDS, buildingsHere, cellHoneyRate, groundPlaces, HEART, initialState, levelPrice, permits, posts, workingNow, type BuildingKind, type GameState } from './engine';
import { D } from './num';
import { acted, habited } from './cadence.test-helper';
import { alsoHeld, army, crafted, raised } from './ground.test-helper';
import { bought } from './saved.test-helper';

/** `state` with the honey for any level these tests raise. */
const rich = (state: GameState): GameState => ({ ...state, honey: D(1e6) });

describe('raising a building (spec 09, Buildings)', () => {
  it('costs 120 honey for the first level and ×3.5 a level, rounded, the same for each kind and on every shell', () => {
    expect([0, 1, 2, 3].map((n) => levelPrice(n).toNumber())).toEqual([120, 420, 1470, 5145]);
    for (const s of [habited(), advanceTo(initialState(5, 'samael'), 0)]) {
      for (const kind of buildingsHere(s)) {
        const one = bought(rich(s), [kind]);
        expect(one.honey.toNumber(), kind).toBe(1e6 - 120);
        expect(bought(one, [kind]).honey.toNumber(), kind).toBe(1e6 - 540);
      }
    }
  });

  it('stands at once, in the same tending, with no builder’s work', () => {
    const s = bought(rich(habited()), ['armoury', 'armoury']);
    expect(s.buildings.armoury).toEqual({ level: 2 });
    expect(workingNow(s).armoury).toMatchObject({ level: 2, acts: 2 });
  });

  it('is refused while the honey is short, and waits in focus', () => {
    const s = habited();
    expect(s.honey.toNumber()).toBe(540);
    expect(permits(s, { type: 'raise', building: 'lodge' })).toBe(true);
    const spent = bought({ ...s, honey: D(180) }, ['lodge']); // 60 left
    expect(permits(spent, { type: 'raise', building: 'lodge' })).toEqual({ refused: true });
    expect(permits(spent, { type: 'raise', building: 'nursery' })).toEqual({ refused: true });
    const focused = acted(rich(s), { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 50, at: 0 });
    expect(permits(focused, { type: 'raise', building: 'lodge' })).toEqual({ waits: 'focus' });
  });

  it('has no last level', () => {
    const s = bought({ ...habited(), honey: D('1e40') }, Array<BuildingKind>(60).fill('nursery'));
    expect(s.buildings.nursery.level).toBe(60);
    expect(permits(s, { type: 'raise', building: 'nursery' })).toBe(true);
  });

  it('no building rises in a session', () => {
    const begun = acted(rich(habited()), { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 50, at: 0 });
    expect(advance(begun, 3000, 'focus').buildings).toEqual(begun.buildings);
  });
});

describe('a building is the Heart’s (ADR 0036)', () => {
  it('needs no ground: it is raised however little the hive holds, and every held cell keeps its places', () => {
    const plain = crafted({ '1,0': { yield: 4 }, '0,1': { yield: 4 }, '1,-1': { yield: 8 } }, 400);
    const s = bought(rich(plain), ['armoury', 'lodge', 'nursery', 'chandlery']);
    expect(groundPlaces(s)).toBe(groundPlaces(plain));
    expect(groundPlaces(s)).toBe(4 * 4);
    expect(posts(s)['1,0']!.workers).toBeGreaterThanOrEqual(4);
  });

  it('works on at its level whatever ground the hive loses', () => {
    const s = raised(alsoHeld(habited(), '2,0', '1,1'), { nursery: 3, armoury: 2, lodge: 1 });
    const cells = Object.fromEntries(Object.entries(s.map.cells).map(([k, c]) => [k, k === HEART ? c : { ...c, side: 'shell' as const }]));
    const alone = { ...s, map: { ...s.map, cells } };
    for (const kind of BUILDING_KINDS) expect(workingNow(alone)[kind], kind).toEqual(workingNow(s)[kind]);
  });
});

describe('a deposit’s comb', () => {
  it('a deposit’s raised comb makes ×1.3 its yield, with no more places (spec 09, Honey)', () => {
    // 16 workers fill the places of the four cells; the comb takes five more, given up.
    const plain = crafted({ '1,0': { yield: 4 } }, 21);
    const comb = acted(plain, { type: 'raiseComb', cell: '1,0', at: 0 });
    expect(posts(comb)['1,0']?.workers).toBe(4);
    // 4 workers × ×4 × 1.3 × 0.1 honey/s.
    expect(cellHoneyRate(comb, '1,0').toNumber()).toBeCloseTo(2.08, 6);
  });
});

describe('a building in play', () => {
  it('stays as it is in tending', () => {
    const s = army(habited());
    expect(advance(s, 3600, 'tending')).toBe(s);
  });

});
