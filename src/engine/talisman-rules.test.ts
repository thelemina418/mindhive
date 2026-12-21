import { describe, expect, it } from 'vitest';
import { advance, alarmReadout, cellRoom, harvestOrderOf, propolis, room, wallsCapNow, frontWalls, HEART, initialState, permits, strikePlanOf, talismanReadout, talismansOn, TUNING, warmth, warmthAt, type GameState, type Planet } from './engine';
import { acted, habited } from './cadence.test-helper';
import { placed } from './saved.test-helper';
import { alsoHeld, broodOf, crafted } from './ground.test-helper';

/** `state` with `planetTime` credited: hours play could reach, spread to keep the test fast. */
const withTime = (planetTime: GameState['planetTime'], state: GameState = habited()): GameState => ({ ...state, planetTime });

/** Each planet's points, placed and in hand, as the readout gives them. */
const hand = (state: GameState, planet: Planet) => talismanReadout(state).find((t) => t.planet === planet)!;

describe('placing a 2-point or 3-point talisman (spec 07, #428, #433)', () => {
  // ♂ level 8 at 23h: three points.
  const three = withTime({ Mars: 23 * 3600 });

  it('costs its points from the planet’s hand', () => {
    const s = acted(three, { type: 'placeTalisman', planet: 'Mars', cell: HEART, points: 2, at: 0 });
    expect(talismansOn(s.talismans, HEART)).toEqual([{ planet: 'Mars', cell: HEART, points: 2 }]);
    expect(hand(s, 'Mars')).toMatchObject({ points: 3, placed: 2, inHand: 1 });
    expect(permits(s, { type: 'placeTalisman', planet: 'Mars', cell: '1,0', points: 2 })).toEqual({ refused: true });
    expect(permits(s, { type: 'placeTalisman', planet: 'Mars', cell: '1,0' })).toBe(true);
  });

  it('a 3-point one, one a planet at most', () => {
    const s = acted(three, { type: 'placeTalisman', planet: 'Mars', cell: HEART, points: 3, at: 0 });
    expect(hand(s, 'Mars').inHand).toBe(0);
    // ☉ at 300h of all focus has five points: still one 3-point.
    const sun = acted(withTime({ Sun: 300 * 3600 }), { type: 'placeTalisman', planet: 'Sun', cell: HEART, points: 3, at: 0 });
    expect(hand(sun, 'Sun').inHand).toBe(2);
    expect(permits(sun, { type: 'placeTalisman', planet: 'Sun', cell: '1,0', points: 3 })).toEqual({ refused: true });
    expect(permits(sun, { type: 'placeTalisman', planet: 'Sun', cell: '1,0', points: 2 })).toBe(true);
  });

  it('moves and lifts by its points, keeping them', () => {
    const s = acted(three, { type: 'placeTalisman', planet: 'Mars', cell: HEART, points: 2, at: 0 }, { type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 });
    const moved = acted(s, { type: 'moveTalisman', planet: 'Mars', from: HEART, to: '1,0', points: 2, at: 0 });
    expect(talismansOn(moved.talismans, '1,0')).toEqual([{ planet: 'Mars', cell: '1,0', points: 2 }]);
    expect(talismansOn(moved.talismans, HEART)).toEqual([{ planet: 'Mars', cell: HEART, points: 1 }]);
    const lifted = acted(moved, { type: 'liftTalisman', planet: 'Mars', cell: '1,0', points: 2, at: 0 });
    expect(hand(lifted, 'Mars').inHand).toBe(2);
    expect(permits(lifted, { type: 'liftTalisman', planet: 'Mars', cell: HEART, points: 2 })).toEqual({ refused: true });
  });
});

describe('a 2-point or 3-point talisman is a rule, not a step', () => {
  it('a 2-point ♂ makes no soldier strike harder; a 1-point beside it still does', () => {
    const s = withTime({ Mars: 23 * 3600 });
    const warmths = (g: GameState) => new Map(strikePlanOf(g).front.flatMap((c) => c.edges.map((e) => [`${e.from}>${c.key}`, e.warmth] as const)));
    const ratios = (g: GameState) => [...warmths(s)].map(([k, w]) => warmths(g).get(k)! / w);
    const two = acted(s, { type: 'placeTalisman', planet: 'Mars', cell: HEART, points: 2, at: 0 });
    expect(new Set(ratios(two))).toEqual(new Set([1]));
    const both = acted(two, { type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 });
    expect(Math.max(...ratios(both))).toBeCloseTo(1.1);
  });
});

/** `state` in a breather's shape, spread by hand: no breather is banked at a new attempt's first second. */
const breathing = (state: GameState): GameState => ({ ...state, session: { ...state.session, mode: 'breather' }, breather: { length: 900, elapsed: 0 } });

describe('☽’s 3-point talisman (spec 07, #433)', () => {
  it('in a breather, every other planet’s talisman on its cell or beside it acts by Somnium’s factor', () => {
    const s = withTime({ Mars: 1.5 * 3600, Moon: 23 * 3600 });
    const most = (g: GameState) => Math.max(...strikePlanOf(g).front.flatMap((c) => c.edges.map((e) => e.warmth)));
    const mars = acted(s, { type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 });
    const dreamt = acted(mars, { type: 'placeTalisman', planet: 'Moon', cell: '1,0', points: 3, at: 0 });
    // A step of 0.02 × 5, × `somnium` 3 where `own` would be 1.5.
    expect(most(breathing(dreamt)) / most(breathing(s))).toBeCloseTo(1.3);
    expect(most(dreamt) / most(s)).toBeCloseTo(1.1);
    expect(most(breathing(mars)) / most(breathing(s))).toBeCloseTo(1.1);
  });
});

/** `state` with the row from the Heart toward her held out to 4,-2, by hand. */
const row = (state: GameState): GameState => alsoHeld(state, '2,0', '3,-1', '4,-2');

describe('☉’s talismans on the warmth (spec 07, #428, #433)', () => {
  /** What a cell at level 0 passes on with ☉ at `level`: its loss ÷ ☉'s factor. */
  const carryAt = (level: number): number => 1 - (1 - TUNING.levels.carry[0]!) / (1 + 0.01 * level);

  it('2-point: its cell gives warmth as the Heart does, a second source', () => {
    // ☉ level 5 at 15.5h of all focus: two points.
    const s = row(withTime({ Sun: 15.5 * 3600 }));
    const carry = carryAt(5);
    expect(warmthAt(warmth(s), '4,-2')).toBeCloseTo(carry ** 4);
    const two = acted(s, { type: 'placeTalisman', planet: 'Sun', cell: '4,-2', points: 2, at: 0 });
    expect(warmthAt(warmth(two), '4,-2')).toBeCloseTo(1);
    expect(warmthAt(warmth(two), '3,-1')).toBeCloseTo(carry);
    expect(warmthAt(warmth(two), '1,0')).toBeCloseTo(carry);
  });

  it('3-point: no warmth is lost along the shortest way of held cells between its cell and the Heart', () => {
    // ☉ level 8 at 45.5h: three points.
    const s = row(withTime({ Sun: 45.5 * 3600 }));
    const carry = carryAt(8);
    const three = acted(s, { type: 'placeTalisman', planet: 'Sun', cell: '4,-2', points: 3, at: 0 });
    for (const k of ['1,0', '2,0', '3,-1', '4,-2']) expect(warmthAt(warmth(three), k)).toBeCloseTo(1);
    // Off the way, a cell loses as it did, from the warmer way beside it.
    expect(warmthAt(warmth(three), '0,1')).toBeCloseTo(carry);
  });
});

describe('☿’s 2-point talisman (spec 07, #428)', () => {
  it('taking her cells beside it raises no alarm', () => {
    // ☿ level 5 at 8h: two points.
    const lilith = withTime({ Mercury: 8 * 3600 }, initialState(5, 'lilith'));
    const alarmOf = (g: GameState) => alarmReadout(g)!.alarm;
    const out = row(lilith);
    const quiet = acted(out, { type: 'placeTalisman', planet: 'Mercury', cell: '3,-1', points: 2, at: 0 });
    expect(alarmOf(out)).toBeGreaterThan(alarmOf(alsoHeld(lilith, '2,0', '3,-1')));
    // 4,-2 is beside it, so the hive reads as if it held only up to 3,-1.
    expect(alarmOf(quiet)).toBe(alarmOf(alsoHeld(lilith, '2,0', '3,-1')));
  });
});

/** `state` played a second at a time in focus until her first husk has struck. */
const firstHusk = (state: GameState): GameState => {
  let g = state;
  while (g.hive.tally.husksCame === 0) g = advance(g, 1, 'focus');
  return g;
};

/** A new Lilith attempt (seed 5) with `planetTime`, no walls kept past those standing, and the walls given on its cells of the front, by hand. */
const walled = (planetTime: GameState['planetTime'], walls: Record<string, number>): GameState => {
  const s = withTime(planetTime, initialState(5, 'lilith'));
  const w = Object.fromEntries(Object.entries(walls).map(([k, n]) => [k, { wax: n * 100, scaffolds: n }]));
  return { ...s, walls: { ...s.walls, ...w }, orders: { ...s.orders, keep: 0 } };
};

describe('the talismans her husks answer to (spec 07, #428, #433)', () => {
  it('☿’s 3-point: her husks strike its cell before any other, wherever on the front it stands', () => {
    const s = walled({ Mercury: 23 * 3600 }, { '1,-1': 2, '1,0': 3, '0,1': 2 });
    expect(frontWalls(s)[0]!.key).not.toBe('1,0');
    const lured = acted(s, { type: 'placeTalisman', planet: 'Mercury', cell: '1,0', points: 3, at: 0 });
    expect(frontWalls(lured)[0]!.key).toBe('1,0');
    expect(firstHusk(lured).walls['1,0']!.wax).toBe(200);
  });

  it('☽’s 2-point: in a breather her husks pass over its area, to the front cell with the least wax outside it', () => {
    const s = walled({ Moon: 8 * 3600 }, { '1,-1': 2, '1,0': 3, '0,1': 1 });
    // ☽'s on 0,1 reaches 0,1 and 1,0, not 1,-1.
    const passed = acted(s, { type: 'placeTalisman', planet: 'Moon', cell: '0,1', points: 2, at: 0 });
    expect(frontWalls(passed)[0]!.key).toBe('0,1');
    expect(frontWalls(breathing(passed)).map((w) => w.key)).toEqual(['1,-1']);
    // Every cell of the front in its area: her husks strike as if it were not there.
    const all = acted(s, { type: 'placeTalisman', planet: 'Moon', cell: HEART, points: 2, at: 0 });
    expect(frontWalls(breathing(all))[0]!.key).toBe('0,1');
  });

  it('♄’s 2-point: a wall emptied in its area keeps its scaffold', () => {
    const s = walled({ Saturn: 8 * 3600 }, { '1,-1': 3, '1,0': 3, '0,1': 3 });
    const scaffolds = (g: GameState) => Object.values(firstHusk(g).walls).map((w) => w.scaffolds).sort();
    expect(scaffolds(s)).toEqual([2, 3, 3]);
    expect(scaffolds(acted(s, { type: 'placeTalisman', planet: 'Saturn', cell: HEART, points: 2, at: 0 }))).toEqual([3, 3, 3]);
  });

  it('♄’s 3-point: a husk striking a cell beside it takes its wax from the talisman’s cell first, while it has enough', () => {
    const s = walled({ Saturn: 23 * 3600 }, { '1,-1': 2, '1,0': 3, '0,1': 2 });
    const shielded = acted(s, { type: 'placeTalisman', planet: 'Saturn', cell: '1,0', points: 3, at: 0 });
    const struck = firstHusk(shielded);
    expect([struck.walls['1,-1']!.wax, struck.walls['1,0']!.wax, struck.walls['0,1']!.wax]).toEqual([200, 200, 200]);
    // With too little wax on its own cell, the husk strikes the cell beside it as it would have.
    const thin = { ...shielded, walls: { ...shielded.walls, '1,0': { wax: 50, scaffolds: 0 }, '0,1': { wax: 0, scaffolds: 0 } } };
    const lost = firstHusk(thin);
    expect(lost.map.cells['0,1']!.side).toBe('shell');
    expect(lost.walls['1,0']!.wax).toBe(50);
  });
});

/** `state` past what the front can use, with 400 bees: every edge of her front full. */
const striking = (state: GameState): GameState => {
  const pastUse = acted(state, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
  return { ...pastUse, hive: { ...pastUse.hive, ...broodOf(400) } };
};

describe('♂’s talismans on the strike (spec 07, #428, #433)', () => {
  it('2-point: soldiers in its area strike her cells two away as well as those beside them', () => {
    // ♂ level 5 at 8h: two points.
    const s = striking(withTime({ Mars: 8 * 3600 }));
    expect(strikePlanOf(s).front.map((c) => c.key)).not.toContain('3,-1');
    const far = acted(s, { type: 'placeTalisman', planet: 'Mars', cell: '1,0', points: 2, at: 0 });
    const plan = strikePlanOf(far);
    const two = plan.front.find((c) => c.key === '3,-1')!;
    expect(two.edges.map((e) => e.from)).toEqual(expect.arrayContaining(['1,0', '1,-1']));
    expect(plan.room).toBeGreaterThan(strikePlanOf(s).room);
    // Readout equals play.
    const struck = plan.front.find((c) => c.strike > 0 && c.key === '3,-1');
    if (struck !== undefined) expect(advance(far, 1, 'focus').map.cells['3,-1']!.hold.toNumber()).toBeLessThan(far.map.cells['3,-1']!.hold.toNumber());
  });

  it('the front can use the soldiers the 2-point’s far edges take, and any number beside the 3-point', () => {
    const s = withTime({ Mars: 23 * 3600 });
    const far = acted(s, { type: 'placeTalisman', planet: 'Mars', cell: '1,0', points: 2, at: 0 });
    expect(room(far).use).toBe(room(s).use + strikePlanOf(striking(far)).room - strikePlanOf(striking(s)).room);
    expect(room(acted(s, { type: 'placeTalisman', planet: 'Mars', cell: '1,0', points: 3, at: 0 })).use).toBe(Infinity);
  });

  it('3-point: no cap on the soldiers that may strike across its cell’s edges', () => {
    const s = striking(withTime({ Mars: 23 * 3600 }));
    expect(strikePlanOf(s).harriers).toBeGreaterThan(0);
    const open = acted(s, { type: 'placeTalisman', planet: 'Mars', cell: '1,0', points: 3, at: 0 });
    const plan = strikePlanOf(open);
    expect(plan.harriers).toBe(0);
    const edges = plan.front.flatMap((c) => c.edges.filter((e) => e.from === '1,0'));
    expect(edges.length).toBeGreaterThan(0);
    expect(Math.max(...edges.map((e) => e.soldiers))).toBeGreaterThan(Math.max(...strikePlanOf(s).front.flatMap((c) => c.edges.map((e) => e.may))));
  });
});

describe('♃’s talismans on the buildings (spec 07, #428, #433)', () => {
  it('2-point: every building in its area counts one level higher, past the top level too', () => {
    // ♃ level 5 at 8h: two points; ☉ level 3 for the second propolis.
    const s = placed(withTime({ Jupiter: 8 * 3600, Sun: 5.5 * 3600 }, initialState(5, 'lilith')), [['nursery', '1,0'], ['chandlery', '0,1']]);
    const lifted = acted(s, { type: 'placeTalisman', planet: 'Jupiter', cell: '1,0', points: 2, at: 0 });
    expect(room(lifted).nurses).toBe(2 * room(s).nurses);
    // 0,1 is beside 1,0: a chandlery's level more holds one wall more.
    expect(wallsCapNow(lifted)).toBe(wallsCapNow(s) + 1);
    // A level-3 nursery (its top) acts as level 4; its own level is unchanged.
    const top = { ...lifted, buildingLevels: { '1,0': { level: 3, work: 0 } } };
    expect(room(top).nurses).toBe(4 * TUNING.nursery.room);
    expect(top.buildingLevels['1,0']!.level).toBe(3);
  });

  it('3-point: the building on its cell costs no propolis; once it leaves, a building the propolis no longer covers stands down to a site', () => {
    // ♃ level 8 at 23h: three points, and its level-3 propolis: 2 in all.
    const s = placed(withTime({ Jupiter: 23 * 3600 }, initialState(5, 'lilith')), [['nursery', '1,0']]);
    expect(propolis(s)).toEqual({ used: 1, total: 2 });
    const free = acted(s, { type: 'placeTalisman', planet: 'Jupiter', cell: '1,0', points: 3, at: 0 });
    expect(propolis(free).used).toBe(0);
    const full = placed(free, [['lodge', '0,1'], ['armoury', '1,-1']]);
    expect(propolis(full)).toEqual({ used: 2, total: 2 });
    const left = acted(full, { type: 'moveTalisman', planet: 'Jupiter', from: '1,0', to: '0,1', at: 0 });
    // The lodge on 0,1 is free now; the nursery is covered again.
    expect(left.buildings['1,0']).toBe('nursery');
    const lifted = acted(full, { type: 'liftTalisman', planet: 'Jupiter', cell: '1,0', at: 0 });
    expect(lifted.buildings['1,0']).toBeUndefined();
    expect(lifted.sites['1,0']).toBe('nursery');
    // The site waits for propolis: played, it does not rise.
    expect(advance(lifted, 5, 'focus').sites['1,0']).toBe('nursery');
    // Back under the talisman, it rises.
    const back = acted(lifted, { type: 'placeTalisman', planet: 'Jupiter', cell: '1,0', points: 3, at: 0 });
    expect(advance(back, 5, 'focus').buildings['1,0']).toBe('nursery');
  });
});

describe('♀’s talismans on the deposits (spec 07, #428, #433)', () => {
  const worth = (g: GameState, key: string) => harvestOrderOf(g).find((w) => w.key === key)!.worth;

  it('2-point: its cell is worked as a deposit, and a comb can be raised on it; the comb sleeps while the talisman is away', () => {
    // ♀ level 5 at 8h: two points.
    const s = { ...crafted({}, 200), planetTime: { Venus: 8 * 3600 } };
    expect(permits(s, { type: 'raiseComb', cell: '1,0' })).toEqual({ refused: true });
    const worked = acted(s, { type: 'placeTalisman', planet: 'Venus', cell: '1,0', points: 2, at: 0 });
    expect(worth(worked, '1,0') / worth(s, '1,0')).toBeCloseTo(TUNING.talismans.deposit * (1 + 0.02 * 5));
    const comb = acted(worked, { type: 'raiseComb', cell: '1,0', at: 0 });
    expect(cellRoom(comb, '1,0')).toBe(cellRoom(s, '1,0') + TUNING.comb.room);
    const away = acted(comb, { type: 'liftTalisman', planet: 'Venus', cell: '1,0', at: 0 });
    expect(away.combs['1,0']).toBe(1);
    expect(cellRoom(away, '1,0')).toBe(cellRoom(s, '1,0'));
    expect(worth(away, '1,0')).toBeCloseTo(worth(s, '1,0'));
    const back = acted(away, { type: 'placeTalisman', planet: 'Venus', cell: '1,0', points: 2, at: 0 });
    expect(cellRoom(back, '1,0')).toBe(cellRoom(comb, '1,0'));
  });

  it('3-point: no held deposit’s comb counts lower than one level below the comb on its cell', () => {
    // ♀ level 8 at 23h: three points.
    const s = { ...crafted({ '1,0': { yield: 4 }, '0,1': { yield: 4 }, '1,-1': { yield: 4 } }, 200), planetTime: { Venus: 23 * 3600 }, combs: { '1,0': 3, '1,-1': 4 } };
    const floor = acted(s, { type: 'placeTalisman', planet: 'Venus', cell: '1,0', points: 3, at: 0 });
    expect(cellRoom(floor, '0,1')).toBe(cellRoom(s, '0,1') + 2 * TUNING.comb.room);
    expect(worth(floor, '0,1') / worth(s, '0,1')).toBeCloseTo(1 + 2 * TUNING.comb.honey);
    // A comb already higher is unchanged, and no level is raised.
    expect(cellRoom(floor, '1,-1')).toBe(cellRoom(s, '1,-1'));
    expect(floor.combs).toEqual(s.combs);
    // Off a deposit it does nothing.
    const off = acted(s, { type: 'placeTalisman', planet: 'Venus', cell: HEART, points: 3, at: 0 });
    expect(cellRoom(off, '0,1')).toBe(cellRoom(s, '0,1'));
  });
});
