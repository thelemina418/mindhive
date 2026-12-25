/** Raising and moving buildings (spec 09, Buildings; Lost ground): the price of a level, where a first level stands, and what a building's cell holds. */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, BUILDING_KINDS, buildingsHere, buildingOn, cellHoneyRate, freeCell, groundPlaces, HEART, initialState, levelPrice, mayStand, permits, posts, stopped, workerPlaces, workingNow, type BuildingKind, type GameState } from './engine';
import { D } from './num';
import { acted, habited } from './cadence.test-helper';
import { alsoHeld, army, crafted, LILITH_HEART, raised } from './ground.test-helper';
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
    expect(s.buildings.armoury).toEqual({ level: 2, cell: '0,1' });
    expect(workingNow(s).armoury).toMatchObject({ stands: true, level: 2, acts: 2 });
  });

  it('is refused while the honey is short, and waits in focus', () => {
    const s = habited();
    expect(s.honey.toNumber()).toBe(540);
    expect(permits(s, { type: 'raise', building: 'lodge' })).toBe(true);
    const spent = bought({ ...s, honey: D(180) }, ['lodge']); // 60 left
    expect(permits(spent, { type: 'raise', building: 'lodge' })).toEqual({ refused: true });
    expect(permits(spent, { type: 'raise', building: 'nursery' })).toEqual({ refused: true });
    const focused = acted(rich(s), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    expect(permits(focused, { type: 'raise', building: 'lodge' })).toEqual({ waits: 'focus' });
  });

  it('has no last level', () => {
    const s = bought({ ...habited(), honey: D('1e40') }, Array<BuildingKind>(60).fill('nursery'));
    expect(s.buildings.nursery.level).toBe(60);
    expect(permits(s, { type: 'raise', building: 'nursery' })).toBe(true);
  });

  it('no building rises in a session', () => {
    const begun = acted(rich(habited()), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    expect(advance(begun, 3000, 'focus').buildings).toEqual(begun.buildings);
  });
});

describe('the cell a first level stands on (spec 09, Buildings)', () => {
  it('is the free held cell nearest the Heart, then the highest level, then by key', () => {
    const s = habited();
    expect(freeCell(s)).toBe('0,1');
    // The court's cells are all beside the Heart: a level decides between them.
    expect(freeCell({ ...s, levels: { '1,0': { level: 1, work: 0 } } })).toBe('1,0');
    const three = bought(rich(alsoHeld(s, '2,0', '1,1')), ['armoury', 'lodge', 'nursery']);
    expect(new Set([three.buildings.armoury.cell, three.buildings.lodge.cell, three.buildings.nursery.cell])).toEqual(new Set(['0,1', '1,-1', '1,0']));
    // Every cell beside the Heart taken: the next is one further out.
    expect(freeCell(three)).toBe('1,1');
  });

  it('is never a deposit, a heart, her ground or a cell with a building', () => {
    const s = raised(crafted({ '0,1': { yield: 4 }, '1,-1': { yield: 8 } }), { lodge: 1 });
    expect(s.buildings.lodge.cell).toBe('1,0');
    for (const cell of ['0,1', '1,-1', '1,0', HEART, LILITH_HEART, '9,0', '99,99']) expect(mayStand(s, cell), cell).toBe(false);
    // No cell is left: another building's first level waits for ground, and the lodge's next needs none.
    expect(freeCell(s)).toBeNull();
    expect(permits(rich(s), { type: 'raise', building: 'nursery' })).toEqual({ refused: true });
    expect(permits(rich(s), { type: 'raise', building: 'lodge' })).toBe(true);
    // The Heart stands on its own cell from the start, and is raised where it stands.
    expect(permits(rich(s), { type: 'raise', building: 'heart' })).toBe(true);
  });
});

describe('moving a building (spec 09, Buildings)', () => {
  const two = (): GameState => bought(rich(habited()), ['armoury', 'lodge']);

  it('costs nothing, keeps its level, and goes to a free held cell alone', () => {
    const s = two();
    const moved = acted(s, { type: 'moveBuilding', building: 'armoury', to: '1,0', at: 0 });
    expect(moved.buildings).toEqual({ ...s.buildings, armoury: { level: 1, cell: '1,0' } });
    expect(moved.honey.eq(s.honey)).toBe(true);
    for (const to of [s.buildings.lodge.cell!, s.buildings.armoury.cell!, HEART, '9,0', LILITH_HEART]) expect(permits(s, { type: 'moveBuilding', building: 'armoury', to }), to).toEqual({ refused: true });
  });

  it('never moves the Heart, nor one not raised, and waits in focus', () => {
    expect(permits(two(), { type: 'moveBuilding', building: 'heart', to: '1,0' })).toEqual({ refused: true });
    expect(permits(two(), { type: 'moveBuilding', building: 'nursery', to: '1,0' })).toEqual({ refused: true });
    const focused = acted(two(), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    expect(permits(focused, { type: 'moveBuilding', building: 'armoury', to: '1,0' })).toEqual({ waits: 'focus' });
  });
});

describe('a building’s cell', () => {
  it('holds no workers, where the Heart’s own does', () => {
    const plain = crafted({ '1,0': { yield: 1 } }, 400);
    const s = { ...plain, buildings: { ...plain.buildings, lodge: { level: 1, cell: '1,0' } } };
    expect(workerPlaces(s.buildings, '1,0')).toBe(0);
    expect(posts(s)['1,0']?.workers ?? 0).toBe(0);
    expect(groundPlaces(s)).toBe(groundPlaces(plain) - 4);
    expect(posts(s)[HEART]!.workers).toBeGreaterThan(4);
    expect(buildingOn(s.buildings, '1,0')).toBe('lodge');
    expect(buildingOn(s.buildings, HEART)).toBeNull();
  });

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

  it('is stopped only once raised and on ground of hers', () => {
    const s = army(habited());
    expect(BUILDING_KINDS.map((k) => stopped(s, k))).toEqual(BUILDING_KINDS.map(() => false));
    const cell = s.buildings.armoury.cell!;
    const lost = { ...s, map: { ...s.map, cells: { ...s.map.cells, [cell]: { ...s.map.cells[cell]!, side: 'shell' as const } } } };
    expect(BUILDING_KINDS.filter((k) => stopped(lost, k))).toEqual(['armoury']);
  });
});
