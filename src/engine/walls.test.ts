/**
 * The hive's wax against her raids (spec 09, Push back; #479): her alarm,
 * the chandlers' laying and what it costs, the Chandlery's row, the wall a
 * cell just taken starts with, and a building stopping when she takes its
 * cell (Lost ground).
 */
import { describe, expect, it } from 'vitest';
import { advance, alarm, alarmReadout, bees, BUILDING_KINDS, buildingsHere, byWax, distance, freeCell, frontWalls, hatchingNow, heartOf, hiveFront, honeyRate, huskTakes, initialState, layingNow, leverReadout, mapCells, permits, shellById, startToHer, stopped, struckable, waxNow, waxPrice, workersNow, workingNow, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld, army, raised, trained } from './ground.test-helper';
import { onFront, waxIn } from './laying.test-helper';
import { D } from './num';

const LILITH = shellById('lilith');
const HER_HEART = heartOf(LILITH);

/** `state` after `seconds` of visible focus played. */
const played = (state: GameState, seconds: number): GameState => advance(state, seconds, 'focus');

describe('her alarm (spec 09, Push back)', () => {
  it('starts at 0, the hive’s first ground 16 cells from her heart along the ground', () => {
    expect(startToHer(LILITH)).toBe(16);
    expect(alarm(initialState(5, 'lilith'))).toBe(0);
  });

  it('rises a step for each cell nearer her heart the hive holds, and falls when she takes the ground back', () => {
    const s = initialState(5, 'lilith');
    const near = mapCells(LILITH).map((p) => p.key).find((k) => distance(LILITH, k, HER_HEART) === 13 && s.map.cells[k]!.side === 'shell')!;
    const held = alsoHeld(s, near);
    expect(alarm(held)).toBe(3);
    expect(alarm(s)).toBe(0);
  });

  it('reaches at most 15, beside her heart: every 1:30 a husk for each cell they may strike, each taking 801', () => {
    const s0 = initialState(5, 'lilith');
    const all = alsoHeld(s0, ...mapCells(LILITH).map((p) => p.key).filter((k) => k !== HER_HEART));
    const r = alarmReadout(all)!;
    expect(r.alarm).toBe(15);
    expect(r.every).toBe(90);
    // The cells beside her heart are all her husks may strike: 31 would come, and each strikes one of its own.
    const struck = struckable(LILITH, all.map.cells).length;
    expect(struck).toBeLessThan(31);
    expect([r.size, r.takes]).toEqual([struck, 801]);
    expect(r.next).toEqual({ every: 90, size: struck, takes: 961, price: waxPrice(16) });
  });

  it('is none on Propylaia, who sends no raids', () => {
    expect(alarmReadout(initialState(5))).toBeNull();
    expect(alarm(alsoHeld(initialState(5), '3,0', '4,0'))).toBe(0);
  });
});

describe('chandlers’ wax (spec 09, Push back, Wax)', () => {
  const takes = (s: GameState): number => huskTakes(LILITH.raids!, alarm(s));

  it('is laid by chandlers alone, the least wax first, three to a cell, at 0.25 a second × their building’s and the cell’s levels', () => {
    const s = onFront(4);
    const order = byWax(LILITH, s.map.cells, s.wax);
    const each = workingNow(s).chandlery.each;
    expect(each).toBeCloseTo(0.25 * 1.08, 9);
    expect(layingNow(s)).toEqual([
      { key: order[0], chandlers: 3, rate: expect.closeTo(3 * each, 9) },
      { key: order[1], chandlers: 1, rate: expect.closeTo(each, 9) },
    ]);
    expect(layingNow(onFront())).toEqual([]);
    // Every worker makes honey.
    expect(workersNow(s).reduce((n, w) => n + w.full + w.crowd, 0)).toBe(bees(s).workers);
    const high = { ...s, levels: { [order[0]!]: { level: 5, work: 0 } } };
    expect(layingNow(high)[0]!.rate).toBeCloseTo(3 * each * 1.16 ** 5, 9);
  });

  it('finishes a wall before the next is begun, so chandlers do not fly between cells every second (#503)', () => {
    const s = { ...onFront(3), honey: D(1e9), wax: {} };
    // Where the three chandlers lay, second by second, over half an hour before her raids come.
    const at: string[] = [];
    let now: GameState = { ...s, husks: { ...s.husks, next: 1e9 } };
    const wall = takes(now);
    for (let t = 0; t < 1800; t++) {
      const laying = layingNow(now);
      at.push(laying.map((l) => l.key).join());
      now = advance(now, 1, 'focus');
    }
    const moves = at.filter((k, i) => i > 0 && k !== at[i - 1]).length;
    const laid = Object.values(now.wax).reduce((n, w) => n + w, 0);
    expect(laid).toBeGreaterThan(3 * wall);
    // One move a wall laid, at the most, and the one to the wall begun last.
    expect(moves).toBeLessThanOrEqual(Math.floor(laid / wall + 1e-9) + 1);
    // And no cell is given its second wall before every cell has its first.
    const walls = byWax(LILITH, now.map.cells, now.wax).map((k) => Math.floor((now.wax[k] ?? 0) / wall + 1e-9));
    expect(Math.max(...walls) - Math.min(...walls)).toBeLessThanOrEqual(1);
  });

  it('is paid in honey as it is laid, dearer with her alarm: what the readout says is what the next second takes', () => {
    const s = onFront(6);
    const { laid, cost } = waxNow(s);
    expect(laid).toBeGreaterThan(0);
    expect(cost).toBeCloseTo(laid * waxPrice(alarm(s)), 9);
    const next = played(s, 1);
    expect(waxIn(next)).toBeCloseTo(laid, 9);
    expect(next.honey.toNumber()).toBeCloseTo(s.honey.toNumber() + honeyRate(s).toNumber() - cost, 6);
    expect(next.hive.tally.waxLaid).toBeCloseTo(laid, 9);
    expect(next.hive.tally.waxHoney.toNumber()).toBeCloseTo(cost, 9);
  });

  it('is laid as far as the honey covers it, and not at all with none', () => {
    // A second's honey alone, less than the wax costs: all of it goes, and the honey never falls under 0.
    const s = { ...onFront(60, 0), hive: { ...onFront(60, 0).hive, brood: 61 } };
    expect(waxNow({ ...s, honey: D(1e6) }).cost).toBeGreaterThan(honeyRate(s).toNumber());
    expect(waxNow(s).cost).toBeCloseTo(honeyRate(s).toNumber(), 9);
    expect(played(s, 1).honey.toNumber()).toBeCloseTo(0, 9);
  });

  it('stops at three walls a cell, each the wax one husk takes now', () => {
    const s = onFront(6);
    const full = { ...s, wax: Object.fromEntries(byWax(LILITH, s.map.cells, {}).map((k) => [k, 3 * takes(s)])) };
    expect(layingNow(full)).toEqual([]);
    expect(waxNow(full)).toEqual({ wax: full.wax, laid: 0, cost: 0 });
    expect(frontWalls(full).every((w) => w.full === 3 && w.part === null && w.stands)).toBe(true);
    // Walls thin as she is roused: the same wax is fewer of them.
    const roused = { ...full, vows: { vigil: 1 } };
    expect(alarm(roused)).toBe(alarm(full) + 2);
    expect(frontWalls(roused).every((w) => w.full === 2 && w.part !== null)).toBe(true);
  });

  it('stops when fewer chandlers are wanted: with none wanted, none is laid and no honey is taken', () => {
    const s = acted(onFront(6), { type: 'setWant', caste: 'chandlers', want: 0, at: 0 });
    expect(bees(s).chandlers).toBe(0);
    expect(waxNow(s).cost).toBe(0);
    expect(played(s, 60).hive.tally.waxHoney.toNumber()).toBe(0);
  });
});

describe('the Chandlery (spec 09, Push back)', () => {
  it('is raised on Lilith, and not on Propylaia, who sends no raids: neither offered nor allowed there', () => {
    expect(buildingsHere(initialState(5, 'lilith'))).toEqual(BUILDING_KINDS.filter((k) => k !== 'shrine'));
    const propylaia = initialState(5);
    expect(buildingsHere(propylaia)).toEqual(['heart', 'nursery', 'lodge', 'armoury']);
    expect(leverReadout(propylaia).map((r) => r.kind)).toEqual(['heart', 'nursery', 'lodge', 'armoury']);
    expect(permits(propylaia, { type: 'raise', building: 'chandlery' })).toEqual({ refused: true });
    expect(permits(initialState(5, 'lilith'), { type: 'raise', building: 'chandlery' })).toBe(true);
  });

  it('says the honey its wax takes, and why it lays none', () => {
    const row = (s: GameState) => leverReadout(s).find((r) => r.kind === 'chandlery')!;
    const s = onFront(6);
    expect(row(s).takes).toBeCloseTo(waxNow(s).cost, 9);
    expect(row(s).now).toBeCloseTo(waxNow(s).laid, 9);
    expect(row(s).idle).toBeNull();
    expect(row(initialState(5, 'lilith')).idle).toBe('no front');
    const full = { ...s, wax: Object.fromEntries(byWax(LILITH, s.map.cells, {}).map((k) => [k, 3 * takesOf(s)])) };
    expect(row(full)).toMatchObject({ idle: 'full', takes: 0 });
  });
});

describe('all the chandlers (spec 09, Push back)', () => {
  const row = (s: GameState) => leverReadout(s).find((r) => r.kind === 'chandlery')!;

  it('are two for each cell her raids may strike, however many there is room for', () => {
    const s = raised(onFront(0), { chandlery: 9, armoury: 9 });
    const front = byWax(LILITH, s.map.cells, {}).length;
    expect(row(s).room!).toBeGreaterThan(2 * front);
    expect(row(s)).toMatchObject({ want: 'all', wanted: 2 * front, all: 2 * front });
    // Trained up to that as the front moves; the rest go to the soldiers.
    let [later, widest] = [{ ...s, hive: { ...s.hive, brood: 200 } } as GameState, front];
    for (let i = 0; i < 1200; i++) {
      later = played(later, 1);
      widest = Math.max(widest, byWax(LILITH, later.map.cells, {}).length);
    }
    expect(bees(later).chandlers).toBe(2 * widest);
    expect(bees(later).soldiers).toBeGreaterThan(bees(later).chandlers);
  });

  it('are none while no cell of hers can be struck, and a number set by hand is trained whatever the front', () => {
    const s = raised(initialState(5, 'lilith'), { chandlery: 9 });
    expect(row(s)).toMatchObject({ wanted: 0, all: 0 });
    expect(bees(played(s, 300)).chandlers).toBe(0);
    const set = acted(s, { type: 'setWant', caste: 'chandlers', want: 5, at: 0 });
    expect(row(set)).toMatchObject({ wanted: 5, all: 0 });
    expect(bees(played(set, 300)).chandlers).toBeGreaterThan(0);
  });
});

/** What a husk takes at `s`'s alarm. */
const takesOf = (s: GameState): number => huskTakes(LILITH.raids!, alarm(s));

describe('a cell just taken (spec 09, Push back)', () => {
  /** `s` with her cell `key`, on the front, struck down by hand to a hold the soldiers take in the next second. */
  const nearly = (state: GameState, key: string): GameState => {
    const s = army(state, 4);
    // A beeline of that one cell, so the soldiers strike it first.
    const r = acted(s, { type: 'setBeeline', beeline: [key], at: 0 });
    return { ...r, map: { ...r.map, cells: { ...r.map.cells, [key]: { ...r.map.cells[key]!, hold: D(0.01) } } } };
  };

  it('starts with one wall, the wax a husk takes at her alarm as it then stands, for no honey', () => {
    const s = onFront();
    const key = frontCellNearest(s);
    const taken = played(nearly(s, key), 1);
    expect(taken.map.cells[key]!.side).toBe('hive');
    expect(alarm(taken)).toBeGreaterThan(alarm(s));
    expect(taken.wax[key]).toBe(takesOf(taken));
    expect(frontWalls(taken).find((w) => w.key === key)).toMatchObject({ full: 1, part: null, stands: true });
    expect(taken.hive.tally.waxHoney.toNumber()).toBe(0);
  });

  it('starts with one at her alarm as Vigil raises it (spec 06, Vows in levels)', () => {
    const s = { ...onFront(), vows: { vigil: 1 } };
    expect(alarm(s)).toBe(alarm(onFront()) + 2);
    const key = frontCellNearest(s);
    const taken = played(nearly(s, key), 1);
    expect(taken.wax[key]).toBe(takesOf(taken));
  });
});

/** The cell of hers on the front nearest her heart, then by key. */
function frontCellNearest(s: GameState): string {
  const front = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && hiveFront(s).some((h) => distance(LILITH, h, k) === 1));
  return front.sort((a, b) => distance(LILITH, a, HER_HEART) - distance(LILITH, b, HER_HEART) || (a < b ? -1 : 1))[0]!;
}

describe('a building on a cell she takes (spec 09, Lost ground)', () => {
  /** The hive on Lilith's front with a nursery at level 2, and 5 nurses in it, on the bare cell her next raid strikes first. */
  const exposed = (): { s: GameState; key: string } => {
    const s0 = onFront();
    const [key] = byWax(LILITH, s0.map.cells, s0.wax);
    const nursed = trained(s0, { nurses: 5 });
    const at = { ...nursed, buildings: { ...nursed.buildings, nursery: { level: 2, cell: key! } } };
    // Every other cell walled past any husk, so only this one falls.
    const wax = Object.fromEntries(byWax(LILITH, s0.map.cells, {}).filter((k) => k !== key).map((k) => [k, 1e6]));
    return { s: acted({ ...at, wax }, { type: 'setWant', caste: 'nurses', want: 5, at: 0 }), key: key! };
  };
  const arrives = (key: string): number => LILITH.raids!.every + 2 * distance(LILITH, HER_HEART, key) - 1;

  it('stops, keeping its level, its cell and its bees, which add nothing', () => {
    const { s, key } = exposed();
    const before = played(s, arrives(key) - 1);
    expect(stopped(before, 'nursery')).toBe(false);
    expect(hatchingNow(before)).toBeGreaterThan(hatchingNow(before, 0));
    const lost = played(s, arrives(key));
    expect(lost.map.cells[key]!.side).toBe('shell');
    expect(stopped(lost, 'nursery')).toBe(true);
    expect(lost.buildings.nursery).toEqual({ level: 2, cell: key });
    expect(lost.hive.trained.nurses).toBe(5);
    expect(hatchingNow(lost)).toBe(hatchingNow(lost, 0));
    expect(lost.hive.buildingsLost.nursery).toBe(1);
  });

  it('works again at its level when the hive retakes the cell, or in tending when it is moved', () => {
    const { s, key } = exposed();
    const lost = played(s, arrives(key));
    const lined = acted(army(lost, 4), { type: 'setBeeline', beeline: [key], at: 0 });
    const back = played({ ...lined, map: { ...lined.map, cells: { ...lined.map.cells, [key]: { ...lined.map.cells[key]!, hold: D(0.01) } } } }, 1);
    expect(back.map.cells[key]!.side).toBe('hive');
    expect(stopped(back, 'nursery')).toBe(false);
    expect(back.buildings.nursery).toEqual({ level: 2, cell: key });
    const moved = acted(lost, { type: 'moveBuilding', building: 'nursery', to: freeCell(lost)!, at: 0 });
    expect(stopped(moved, 'nursery')).toBe(false);
    expect(hatchingNow(moved)).toBeGreaterThan(hatchingNow(moved, 0));
  });
});
