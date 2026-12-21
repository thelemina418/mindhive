import { describe, expect, it } from 'vitest';
import { advanceTo, alarm, alarmReadout, blessing, cellHoneyRate, distance, initialState, reportStart, room, TUNING, warmth, warmthAt, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { climbed } from './virtue.test-helper';
import { climbedTo, fallAndSwarm } from './climb.test-helper';
import { qophWay, regnumCells } from './regnum';
import { advance, bees, combOf, depthOf, neighbours, shellById, virtuesOf } from './engine';
import { crafted, LILITH as LILITH_SHELL } from './ground.test-helper';
import { tethStrike } from './path-rules';
import { D } from './num';
import { alsoHeld, LILITH, LILITH_HEART } from './ground.test-helper';

/** Lilith's row toward her heart held by hand, 11 from her heart where the hive began 16 away: five steps. */
const near = alsoHeld(initialState(5, 'lilith'), '2,0', '3,-1', '4,-2', '5,-2', '6,-3', '7,-3');

describe('the paths on her alarm (spec 06, The paths\' virtues)', () => {
  it('Shin: one step lower for each of Regnum\'s cells', () => {
    // Samael fallen: Silentium's 3 steps off five; Lilith with it, Shin's one a cell.
    const s = climbed(near, 3);
    expect(alarm(s)).toBe(2);
    // Regnum's cells set by hand: they are laid only at a swarm, which would lay this hand-held row afresh.
    expect(alarm({ ...s, regnum: ['1,0', '1,-1'] })).toBe(0);
    expect(alarm({ ...climbed(near, 2), regnum: ['1,0', '1,-1'] })).toBe(5);
  });

  it('Peh: a deposit taken raises none', () => {
    const fresh = initialState(5, 'lilith');
    const deposit = Object.keys(fresh.map.cells)
      .filter((k) => fresh.map.cells[k]!.yield > 1 && fresh.map.cells[k]!.side === 'shell' && k !== LILITH_HEART)
      .sort((a, b) => distance(LILITH, a, LILITH_HEART) - distance(LILITH, b, LILITH_HEART))[0]!;
    const s = alsoHeld(fresh, deposit);
    // Samael fallen, not A'arab Zaraq: Silentium's 3 off what the deposit raised.
    const raised = alarm(climbed(s, 0));
    expect(raised).toBeGreaterThan(3);
    expect(alarm(climbed(s, 3))).toBe(raised - 3);
    expect(alarm(climbed(s, 4))).toBe(0);
  });

  it('Mem: each demon\'s fall takes a step off', () => {
    // The demon 6,0 held, 9 from her heart: seven steps, Silentium's 3 off them; Golachab fallen, Mem's one more.
    const s = alsoHeld(near, '6,0');
    expect(alarm(climbed(s, 5))).toBe(4);
    expect(alarm(climbed(s, 6))).toBe(3);
    expect(alarm(climbed(near, 6))).toBe(2);
  });

  it('Resh: rises no step through a breather, and holds the steps back to come when it ends', () => {
    const fresh = initialState(5, 'lilith');
    const row = ['2,0', '3,-1', '4,-2', '5,-2', '6,-3', '7,-3'];
    // The breather began on the hive's first ground; the row was taken in it.
    const breathing: GameState = {
      ...near,
      session: { ...near.session, mode: 'breather', from: reportStart(fresh) },
      breather: { length: 900, elapsed: 0 },
      hive: { ...near.hive, played: 6, changes: row.map((cell, i) => ({ step: i + 1, won: true, cell })) },
    };
    expect(alarm(climbed(breathing, 2))).toBe(5);
    expect(alarm(climbed(breathing, 3))).toBe(0);
    expect(alarmReadout(climbed(breathing, 3))?.held).toBe(2);
    expect(alarm(climbed({ ...breathing, session: { ...breathing.session, mode: 'focus' } }, 3))).toBe(2);
  });
});

/** `state` in a breather that began at its hive's step now, spread by hand. */
const breather = (state: GameState): GameState => ({ ...state, session: { ...state.session, mode: 'breather', from: reportStart(state) }, breather: { length: 900, elapsed: 0 } });

describe('the paths on the warmth (spec 06, The paths\' virtues)', () => {
  const row = alsoHeld(habited(), '2,0', '3,-1', '4,-2');
  const carry = TUNING.levels.carry[0]!;

  it('Ayin: Claritas reaches a cell further for each rank of Silentium', () => {
    // Thagirion and Samael fallen: Claritas 1, Silentium 1, two cells out lose nothing.
    const s = climbed(row, 5);
    expect(warmthAt(warmth(s), '2,0')).toBeCloseTo(1);
    expect(warmthAt(warmth(s), '3,-1')).toBeCloseTo(carry);
  });

  it('Samekh: in a breather warmth loses nothing across any held cell', () => {
    const s = climbed(row, 5);
    expect(warmthAt(warmth(breather(s)), '4,-2')).toBeCloseTo(1);
    expect(warmthAt(warmth(breather(climbed(row, 4))), '4,-2')).toBeLessThan(1);
  });

  it('Lamed: a cell taken this session is as warm as the Heart until it ends', () => {
    const begun = acted(advanceTo(row, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    // The cell's taking written into the session's log by hand: play takes 4,-2 only after a long session on this crafted row.
    const taken: GameState = { ...begun, hive: { ...begun.hive, played: begun.hive.played + 1, changes: [{ step: begun.hive.played + 1, won: true, cell: '4,-2' }] } };
    // Golachab fallen with Thagirion; the cell beyond it as warm as from the Heart one out.
    expect(warmthAt(warmth(climbed(taken, 6)), '4,-2')).toBeCloseTo(1);
    expect(warmthAt(warmth(climbed(taken, 5)), '4,-2')).toBeLessThan(1);
    expect(warmthAt(warmth(climbed(acted(taken, { type: 'endFocus', at: 0 }), 6)), '4,-2')).toBeLessThan(1);
  });
});

describe('the paths on combs and nurseries (spec 06, The paths\' virtues)', () => {
  it('Tzaddi: in a breather every comb gives honey as if one level higher', () => {
    const fresh = initialState(5, 'lilith');
    const deposit = Object.keys(fresh.map.cells).find((k) => fresh.map.cells[k]!.yield > 1 && fresh.map.cells[k]!.side === 'shell')!;
    const s = alsoHeld(habited(), deposit);
    const rate = (g: GameState) => cellHoneyRate(g, deposit).toNumber();
    expect(rate(breather(climbed(s, 3)))).toBeGreaterThan(0);
    // A'arab Zaraq fallen with Gamaliel: a comb at none gives as at level 1.
    expect(rate(breather(climbed(s, 4))) / rate(breather(climbed(s, 3)))).toBeCloseTo(1 + TUNING.comb.honey);
    expect(rate(climbed(s, 4))).toBeCloseTo(rate(climbed(s, 3)));
  });

  it('Yod: a nursery inside Claritas\'s reach nurses as if one level higher', () => {
    const s: GameState = { ...habited(), buildings: { '1,0': 'nursery' }, buildingLevels: { '1,0': { level: 1, work: 0 } } };
    expect(room(climbed(s, 6)).nurses).toBe(TUNING.nursery.room);
    // Gha'agsheblah fallen with Thagirion.
    expect(room(climbed(s, 7)).nurses).toBe(2 * TUNING.nursery.room);
  });
});

describe('Tav (spec 06, The paths\' virtues)', () => {
  // Gamaliel fallen and ♂ at level 2 (1.5h): Somnium's rank 1, Mars picked.
  const dreamer = acted(climbed(habited(), 2, { Mars: 1.5 * 3600 }), { type: 'pickBlessing', planet: 'Mars', picked: true, at: 0 });

  it('strengthens Somnium\'s picks through the attempt\'s first session, and no later one', () => {
    const first = acted(dreamer, { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    expect(blessing(first, 'Mars')).toBeCloseTo(1 + 0.02 * TUNING.somnium * 2);
    const later = { ...first, session: { ...first.session, from: { ...first.session.from!, played: 60 } } };
    expect(blessing(later, 'Mars')).toBeCloseTo(1.04);
  });
});

describe('Qoph and Nun (spec 06, The paths\' virtues)', () => {
  it('Qoph: Regnum\'s cells run first toward the deposit nearest the Heart, and take it once they arrive', () => {
    const shell = shellById('thagirion');
    const map = initialState(5, 'thagirion').map;
    const way = qophWay(shell, map);
    const deposit = way.at(-1)!;
    expect(map.cells[deposit]!.yield).toBeGreaterThan(1);
    // Each one step shallower toward the hive, the first beside its ground.
    way.forEach((k, i) => expect(depthOf(shell, k)).toBe(depthOf(shell, way[0]!) + i));
    expect(regnumCells(shell, map, way.length, true).slice(0, way.length)).toEqual(way);
    expect(regnumCells(shell, map, way.length - 1, true)).toEqual(way.slice(0, -1));
    expect(regnumCells(shell, map, way.length + 2, false)).not.toContain(deposit);
  });

  it('begins an attempt holding that deposit with a comb on it, one level higher under Nun inside Claritas\'s reach', () => {
    // 400 credited hours: Regnum 6; ♀ at 3h: Ubertas 2.
    const after = fallAndSwarm({ ...climbedTo('aarab-zaraq'), planetTime: { Sun: 400 * 3600, Venus: 3 * 3600 } });
    expect(after.ladder.shell).toBe('thagirion');
    const deposits = Object.keys(after.map.cells).filter((k) => after.map.cells[k]!.yield > 1 && after.map.cells[k]!.side === 'hive');
    const way = after.regnum.filter((k) => after.map.cells[k]!.yield > 1);
    expect(way.length).toBe(1);
    expect(deposits).toContain(way[0]);
    expect(combOf(after, way[0]!)).toBe(2);
  });

  it('Nun: a deposit inside Claritas\'s reach starts one comb level higher', () => {
    // Thagirion fallen: Claritas 1, and Ayin's cell for each of Silentium's ranks (☿ at 500h); ♀ at 3h, Ubertas 2.
    const after = fallAndSwarm({ ...climbedTo('thagirion'), planetTime: { Venus: 3 * 3600, Mercury: 500 * 3600 } });
    const shell = shellById(after.ladder.shell);
    const reach = 1 + virtuesOf(after).silentium;
    const deposits = Object.keys(after.map.cells).filter((k) => after.map.cells[k]!.yield > 1);
    expect(deposits.some((k) => depthOf(shell, k) <= reach)).toBe(true);
    expect(deposits.some((k) => depthOf(shell, k) > reach)).toBe(true);
    for (const k of deposits) expect(combOf(after, k)).toBe(depthOf(shell, k) <= reach ? 3 : 2);
  });
});

describe('Teth (spec 06, The paths\' virtues)', () => {
  /** Lilith with every cell of hers struck to almost nothing and a brood to take several in a second, the soldiers' share at none. */
  const weak = (): GameState => {
    const cells = initialState(5, 'lilith').map.cells;
    const s = crafted(Object.fromEntries(Object.keys(cells).filter((k) => cells[k]!.side === 'shell').map((k) => [k, { hold: D(0.01) }])), 400);
    return { ...s, orders: { ...s.orders, soldiers: 50 } };
  };
  const withoutGolachab = (s: GameState): GameState => ({ ...s, ladder: { ...s.ladder, defeats: s.ladder.defeats.filter((d) => d.shell !== 'golachab') } });

  it('makes Largitas\'s bees soldiers of the hive, whatever the caste mix', () => {
    const after = advance(climbed(weak(), 7), 1, 'focus');
    expect(after.hive.cellsTaken).toBeGreaterThan(1);
    expect(after.hive.sworn).toBe(after.hive.cellsTaken);
    const none = { ...after, orders: { ...after.orders, soldiers: 0 } };
    expect(bees(none).soldiers).toBe(after.hive.sworn);
    expect(advance(withoutGolachab(climbed(weak(), 7)), 1, 'focus').hive.sworn).toBe(0);
  });

  it('strikes at once from the cell taken, across its edges into hers, an edge\'s cap across each', () => {
    const cells = initialState(5, 'lilith').map.cells;
    const taken = '2,0';
    const hers = neighbours(LILITH_SHELL, taken).filter((k) => cells[k]!.side === 'shell');
    const warm = { of: new Map([[taken, 0.5]]), from: new Map() };
    const hit = tethStrike(LILITH_SHELL, cells, [taken], 3 * TUNING.castes.perEdge, warm, 2, () => 1);
    expect(hers.length).toBeGreaterThan(3);
    expect(hit.size).toBe(3);
    for (const k of hit.keys()) expect(hers).toContain(k);
    for (const k of hit.keys()) expect(hit.get(k)).toBeCloseTo(TUNING.castes.perEdge * 0.5 * 2);
  });
});

describe('Kaph (spec 06, The paths\' virtues)', () => {
  it('hatches Largitas\'s bees on the deposit when a comb level is raised, soldiers under Teth', () => {
    const fresh = initialState(5, 'lilith');
    const deposit = Object.keys(fresh.map.cells).find((k) => fresh.map.cells[k]!.yield > 1 && fresh.map.cells[k]!.side === 'shell')!;
    const s = { ...alsoHeld(habited(), deposit), hive: { ...habited().hive, brood: 200 } };
    const raised = (g: GameState) => acted(g, { type: 'raiseComb', cell: deposit, at: 0 });
    // ♃ at level 3 (3h): Largitas 2.
    const kaph = climbed(s, 7, { Jupiter: 3 * 3600 });
    expect(raised(kaph).hive.brood - raised(climbed(s, 6, { Jupiter: 3 * 3600 })).hive.brood).toBeCloseTo(2);
    expect(raised(kaph).hive.sworn).toBe(2);
  });
});
