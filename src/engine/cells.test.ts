/** Cells and their builders (spec 09, Cells): levels without end, what one gives, which cells are raised, and what a cell taken back keeps. */
import { describe, expect, it } from 'vitest';
import { advanceTo, bees, buildersNow, builderPosts, cellHoneyRate, cellWork, honeyRate, initialState, permits, posts, priorityReadout, strikes, workedOn, worksAs, type GameState, type Priority } from './engine';
import { acted, focusing, habited } from './cadence.test-helper';
import { alsoHeld, army, LILITH, raised, trained } from './ground.test-helper';
import { D } from './num';

/** A new game on Propylaia (seed 5), its clock started at 0, holding `extra` cells of her court as well, and its cell levels as given, with `builders` of them wanted and trained, and no soldiers, so the front stands still while they work. Their lodge stands on 0,1, at level 1: each does 1.08 a second. The deposits first, of which it holds none, so the level alone orders the cells. */
function court(extra: readonly string[] = [], levels: GameState['levels'] = {}, builders = 2): GameState {
  const s = advanceTo(initialState(5), 0);
  const many = trained({ ...s, hive: { ...s.hive, brood: 40 } }, { builders });
  const wanted = acted(raised(many, { lodge: 6 }), { type: 'setWant', caste: 'builders', want: builders, at: 0 });
  const cells = { ...s.map.cells };
  for (const k of extra) cells[k] = { ...cells[k]!, side: 'hive', hold: D(100), yield: 1 };
  return { ...wanted, orders: { ...wanted.orders, priority: 'deposits' }, map: { ...s.map, cells }, buildings: { ...wanted.buildings, lodge: { level: 1, cell: '0,1' } }, levels };
}

/** `state` played through an untimed focus session from `from` to `to` seconds, ended, and its report closed. */
function session(state: GameState, from: number, to: number): GameState {
  const ended = acted(advanceTo(acted(state, { type: 'beginFocus', habit: null, minutes: null, at: from * 1000 }), to * 1000), { type: 'endFocus', at: to * 1000 });
  return ended.report ? acted(ended, { type: 'dismiss', at: to * 1000 }) : ended;
}

const level = (s: GameState, key: string): number => s.levels[key]?.level ?? 0;
/** The cells builders work on now, in the order they take them. */
const raisedNow = (s: GameState): string[] => buildersNow(s).map((b) => b.key);
const at = (level: number, work = 0) => ({ level, work });

describe('a cell’s level (spec 09, Cells)', () => {
  /** What two builders of a lodge at level 1 do a second, its cell at level 0. */
  const PAIR = 2 * 1.08;

  it('is the first at 300 work, and each after takes ×1.55 the one before', () => {
    expect([0, 1, 2, 10].map(cellWork)).toEqual([300, 465, 300 * 1.55 ** 2, 300 * 1.55 ** 10]);
    // Both builders on the Heart, the nearest of the four cells at level 0.
    const seconds = Math.ceil(300 / PAIR);
    const s = session(court(), 0, seconds - 1);
    expect(level(s, '0,0')).toBe(0);
    expect(s.levels['0,0']!.work).toBeCloseTo((seconds - 1) * PAIR, 6);
    const built = session(s, seconds - 1, seconds);
    expect(level(built, '0,0')).toBe(1);
    // The builders move on to the next lowest cell.
    expect(posts(built)['0,1']).toMatchObject({ builders: 2 });
  });

  it('has no top: a cell at 40 goes on to 41', () => {
    const s = court([], { '0,0': at(40, cellWork(40) - 1), '0,1': at(60), '1,0': at(60), '1,-1': at(60) });
    expect(level(session(s, 0, 1), '0,0')).toBe(41);
  });

  it('rises as many levels as a second’s work covers, and keeps what is left toward the next', () => {
    /** `workedOn`, one level at a time. */
    const stepped = (from: number, work: number) => {
      let [n, left] = [from, work];
      while (left >= cellWork(n) * (1 - 1e-9)) left -= cellWork(n++);
      return { level: n, work: Math.max(0, left) };
    };
    for (const more of [0, 1, 299, 300, 764, 765, 5000, 1e6, 1e12, 1e20]) {
      for (const from of [0, 3, 17]) {
        const [got, want] = [workedOn(from, 0.25 * cellWork(from), more), stepped(from, 0.25 * cellWork(from) + more)];
        expect(got.level, `${from} + ${more}`).toBe(want.level);
        expect(got.work / cellWork(got.level)).toBeCloseTo(want.work / cellWork(want.level), 5);
      }
    }
  });

  it('strengthens what happens there by 16%: the honey made on it, the strike from it', () => {
    const s = court();
    const high = { ...s, levels: { '1,0': at(6) } };
    // Forty bees, 38 workers over the 12 places of three cells: the crowd leans to the higher cell, so its places are read alone.
    const few = (t: GameState): GameState => ({ ...t, hive: { ...t.hive, brood: 14 } });
    expect(cellHoneyRate(few(high), '1,0').toNumber() / cellHoneyRate(few(s), '1,0').toNumber()).toBeCloseTo(1.16 ** 6, 9);
    expect(honeyRate(high).toNumber()).toBeGreaterThan(honeyRate(s).toNumber());
    // The armoury stands on 1,-1, so 1,0's level strengthens the strike from it alone.
    const struck = (t: GameState): number[] => Object.values(strikes({ ...army(t, 4), buildings: { ...army(t, 4).buildings, armoury: { level: 1, cell: '1,-1' } } }));
    expect(struck(high)[0]! / struck(s)[0]!).toBeCloseTo(1.16 ** 6, 9);
  });

  it('is kept by ground taken back that the hive held before, and new ground is at level 0', () => {
    // 2,0 and 2,-1, two of her front cells, struck down to almost nothing; 28 soldiers fill every edge of the front. The hive held 2,0 before, at level 2.
    const c = court([], { '2,0': at(2, 30) }, 0);
    const s = army({ ...c, hive: { ...c.hive, brood: 100 } }, 28);
    const cells = { ...s.map.cells, '2,0': { ...s.map.cells['2,0']!, hold: D(0.001) }, '2,-1': { ...s.map.cells['2,-1']!, hold: D(0.002) } };
    const taken = session({ ...s, map: { ...s.map, cells } }, 0, 1);
    expect([taken.map.cells['2,0']!.side, taken.map.cells['2,-1']!.side]).toEqual(['hive', 'hive']);
    expect(taken.levels['2,0']).toEqual({ level: 2, work: 30 });
    expect(level(taken, '2,-1')).toBe(0);
  });
});

describe('where the builders go (spec 09, Cells)', () => {
  const EIGHT = ['2,-1', '2,0', '1,1', '0,2'];

  it('is the six lowest cells held, the least first, two in full on each', () => {
    const s = court(EIGHT, { '0,0': at(2), '1,0': at(3), '2,0': at(1) }, 12);
    expect(raisedNow(s)).toEqual(['0,1', '1,-1', '0,2', '1,1', '2,-1', '2,0']);
    expect(buildersNow(s).map((b) => b.builders)).toEqual([2, 2, 2, 2, 2, 2]);
  });

  it('finishes a cell begun before it begins another as low', () => {
    expect(raisedNow(court([], { '1,0': at(0, 12) }))[0]).toBe('1,0');
  });

  it('crowds those past the places over the six, whole bees, each doing a quarter', () => {
    const s = court(EIGHT, {}, 20);
    expect(buildersNow(s).map((b) => b.builders)).toEqual([4, 4, 3, 3, 3, 3]);
    const each = buildersNow(s)[0]!.rate / worksAs(4, 2);
    expect(worksAs(4, 2)).toBe(2.5);
    for (const b of buildersNow(s)) expect(b.rate).toBeCloseTo(worksAs(b.builders, 2) * each, 9);
  });

  it('counts a cell of the priority four levels lower than it is', () => {
    const first = (s: GameState, priority: Priority): string => raisedNow({ ...s, orders: { ...s.orders, priority } })[0]!;
    // 1,0 made a deposit by hand; 2,0 and 1,1 on the front, and the lodge on 0,1.
    const ground = (deposit: number): GameState => {
      const s = court(['2,0', '1,1'], { '0,0': at(4), '1,-1': at(4), '1,0': at(deposit), '2,0': at(7), '1,1': at(7), '0,1': at(7) });
      return { ...s, map: { ...s.map, cells: { ...s.map.cells, '1,0': { ...s.map.cells['1,0']!, yield: 4 } } } };
    };
    // At 7 the deposit counts as 3, under the 4 of the lowest; at 9 it counts as 5.
    expect(first(ground(7), 'deposits')).toBe('1,0');
    expect(first(ground(9), 'deposits')).toBe('0,0');
    // 1,-1 is on the front too, and counts as 0.
    expect(first(ground(7), 'front')).toBe('1,-1');
    // The Heart stands on its cell, so it counts as 0.
    expect(first(ground(7), 'buildings')).toBe('0,0');
  });

  it('is nowhere with no builders, and never more than six cells however many there are', () => {
    const s = court(EIGHT);
    expect(builderPosts(LILITH, s.map.cells, {}, new Set(), 0, 1)).toEqual([]);
    expect(builderPosts(LILITH, s.map.cells, {}, new Set(), 1e9, 1)).toHaveLength(6);
    expect(builderPosts(LILITH, s.map.cells, {}, new Set(), 1e9 + 5, 1).reduce((n, b) => n + b.builders, 0)).toBe(1e9 + 5);
  });
});

describe('the builders’ priority (spec 09, Cells)', () => {
  it('is an order, the buildings in a new game (#480), set in tending and read in words', () => {
    const s = habited();
    expect(s.orders.priority).toBe('buildings');
    expect(priorityReadout(s)).toEqual({ name: 'Priority', value: 'under the buildings', effect: null });
    const front = acted(s, { type: 'setPriority', priority: 'front', at: 0 });
    expect(priorityReadout(front).value).toBe('the front');
    expect(priorityReadout(acted(front, { type: 'setPriority', priority: 'buildings', at: 0 })).value).toBe('under the buildings');
    expect(permits(front, { type: 'setPriority', priority: 'front' })).toEqual({ refused: true });
    expect(permits(focusing(25), { type: 'setPriority', priority: 'front' })).toEqual({ waits: 'focus' });
  });
});

describe('Propylaia never pushes back (spec 09, Push back)', () => {
  it('never takes a held cell back, deep in her or at her door: she sends no raids, and the hive has no wax', () => {
    const deep = ['2,-1', '2,0', '1,1', '0,2', '2,-2'];
    const s = session(alsoHeld(court(), ...deep), 0, 3600);
    expect(s.ladder.shell).toBe('propylaia');
    expect(s.hive.cellsLost).toBe(0);
    expect(bees(s).builders).toBe(2);
    for (const k of deep) expect(s.map.cells[k]!.side).toBe('hive');
    expect(s.wax).toEqual({});
    expect(s.husks.flying).toEqual([]);
  });
});
