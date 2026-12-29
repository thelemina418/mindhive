/** The levers (spec 09, Buildings; The panel): what a level gives, the free ones of a planet's practice, and that what a row promises is what the next second makes. */
import { describe, expect, it } from 'vitest';
import { advance, bees, BUILDING_KINDS, cellWork, buildersNow, buildingOf, hatchingNow, HEART, leverOf, leverReadout, magics, initialState, strikes, TRAINED, trainerOf, TUNING, workingNow, type BuildingKind, type ByCaste, type GameState, type Planet } from './engine';
import { PLANETS } from './planets';
import { D } from './num';
import { acted, habited } from './cadence.test-helper';
import { alsoHeld, armed, broodOf, raised, trained } from './ground.test-helper';

/** A hive in focus with room to spare: 60 bees of whom the most a level 3 building trains (9) are nurses, builders and soldiers, on its first ground and three cells more. On Gamaliel for the Shrine, on Lilith, armed for it, for the rest. */
function hive(levels: Partial<Record<BuildingKind, number>> = {}, kind?: BuildingKind): GameState {
  if (kind === 'dance floor') return trained(raised(samael(60), { 'dance floor': 3, ...levels }), { scouts: 2 });
  if (kind === 'shrine') return magical(raised(alsoHeld({ ...gamaliel(), hive: { ...gamaliel().hive, ...broodOf(60) } }, ...RIM), { nursery: 3, armoury: 3, shrine: 3, ...levels }), { nurses: 5, soldiers: 5, melissae: 5 });
  const s = alsoHeld({ ...armed(habited()), hive: { ...habited().hive, ...broodOf(60) } }, '2,0', '1,1', '2,-1');
  return { ...trained(raised(s, { nursery: 3, lodge: 3, armoury: 3, chandlery: 3, ...levels }), { nurses: 5, builders: 5, soldiers: 5, chandlers: 5 }), honey: D(1e9) };
}

/** `habited()` on Samael, where pollen is met, holding what is beside its Heart. */
const samael = (bred: number): GameState => {
  const s = { ...initialState(5, 'samael'), habits: habited().habits, clock: 0 };
  return alsoHeld({ ...s, honey: D(1e9), hive: { ...s.hive, ...broodOf(bred) } }, '2,0', '1,1', '2,-1');
};

/** `habited()` on Gamaliel, where magic is met, and its rim past the first cells. */
const gamaliel = (): GameState => ({ ...initialState(5, 'gamaliel'), habits: habited().habits, clock: 0 });
const RIM = ['2,-1', '1,1', '2,-2', '0,2'];
const magical = (s: GameState, castes: Partial<ByCaste>): GameState => ({ ...trained(s, castes), honey: D(1e9), queen: { ...s.queen, Mars: 2, Moon: 2 } });

const row = (s: GameState, kind: BuildingKind) => leverReadout(s).find((r) => r.kind === kind)!;

/** What the next played second makes of what `kind`'s caste makes, counted off the state it leaves. */
const PLAYED: Readonly<Record<BuildingKind, (s: GameState) => number>> = {
  heart: (s) => {
    // The honey made, what the wax took of it added back.
    const next = advance(s, 1, 'focus');
    return next.hive.tally.made.toNumber() - s.hive.tally.made.toNumber();
  },
  // An hour's hatching, over what the hive hatches with no nurse: 0.003 bees a second.
  nursery: (s) => 3600 * (advance(s, 1, 'focus').hive.brood - s.hive.brood - TUNING.brood.hatch),
  lodge: (s) => {
    // The work in every cell: what its levels took, and what is done toward the next.
    const work = (t: GameState): number => Object.values(t.levels).reduce((n, l) => n + l.work + Array.from({ length: l.level }, (_, i) => cellWork(i)).reduce((m, w) => m + w, 0), 0);
    return work(advance(s, 1, 'focus')) - work(s);
  },
  // What the front's cells lose, with nothing of theirs recovered while they are struck past it.
  armoury: (s) => Object.values(strikes(s)).reduce((n, x) => n + x, 0),
  chandlery: (s) => advance(s, 1, 'focus').hive.tally.waxLaid - s.hive.tally.waxLaid,
  shrine: (s) => Object.values(magics(s)).reduce((n, x) => n + x, 0),
  'dance floor': (s) => 3600 * (advance(s, 1, 'focus').pollen.toNumber() - s.pollen.toNumber()),
};

/** The same ground with every caste far past its places and its cells high: 6,000 bees, a third of them workers crowding eight cells, 1,500 builders six and 1,500 soldiers one cell's edges, over cells at levels 9 to 14. */
function crowded(_levels?: object, kind?: BuildingKind): GameState {
  if (kind === 'dance floor') return trained(raised(samael(6000), { 'dance floor': 3 }), { scouts: 300 });
  // A front of the shell's with work for no more than a dozen melissae, all of them on Gamaliel's rim.
  if (kind === 'shrine') return magical(raised(alsoHeld({ ...gamaliel(), hive: { ...gamaliel().hive, ...broodOf(6000) } }, ...RIM), { armoury: 21, shrine: 2 }), { soldiers: 1500, melissae: 6 });
  const s = alsoHeld({ ...habited(), hive: { ...habited().hive, ...broodOf(6000) } }, '2,0', '1,1', '2,-1', '0,2', '2,-2');
  const at = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive');
  return { ...trained(raised(s, { nursery: 21, lodge: 21, armoury: 21, chandlery: 1, heart: 6 }), { nurses: 900, builders: 1500, soldiers: 1500, chandlers: 5 }), honey: D(1e30), levels: Object.fromEntries(at.map((k, i) => [k, { level: 9 + (i % 6), work: 0 }])) };
}

describe('the gain a row promises is the gain made (spec 09, The panel)', () => {
  for (const [name, hiveOf] of [['with room to spare', hive], ['crowded, on high cells (#476)', crowded]] as const) for (const kind of BUILDING_KINDS) {
    it(`${name} · ${kind}: now, and with its next level raised and staffed`, () => {
      const s = hiveOf({}, kind);
      const read = row(s, kind);
      expect(read.now).toBeGreaterThan(0);
      const same = (played: number, said: number) => expect(played / said).toBeCloseTo(1, 7);
      same(PLAYED[kind](s), read.now);
      const level = acted(s, { type: 'raise', building: kind, at: s.clock ?? 0 });
      const { caste } = leverOf(kind);
      const up = caste === 'workers' ? level : trained(level, { ...s.hive.trained, [caste]: read.staff });
      expect(read.next).toBeGreaterThan(read.now);
      same(PLAYED[kind](up), read.next);
      same(row(up, kind).now, read.next);
      expect(row(up, kind).room).toBe(read.nextRoom);
    });
  }

  it('armoury: the strike read is what the struck cells’ holds fall by', () => {
    const s = hive();
    const next = advance(s, 1, 'focus');
    // Cells with a hold past the second's strike: none is taken, and each loses the strike less what it recovers.
    const fell = Object.entries(strikes(s)).filter(([k]) => next.map.cells[k]!.side === 'shell');
    expect(fell.length).toBeGreaterThan(0);
    const [more] = [raised(s, { armoury: 1 })];
    const falls = (t: GameState, key: string): number => t.map.cells[key]!.hold.toNumber() - advance(t, 1, 'focus').map.cells[key]!.hold.toNumber();
    // Recovery is the same with the level and without it, so the fall differs by the strike's gain alone.
    for (const [key, struck] of fell) expect(falls(more!, key) - falls(s, key)).toBeCloseTo(strikes(more!)[key]! - struck, 6);
  });
});

describe('a level (spec 09, Starting numbers)', () => {
  it('a worker’s honey grows ×1.155 a level of the Heart, and any other caste’s work ×1.08 a level of its building, but a scout’s ×1.05', () => {
    const each = (s: GameState, kind: BuildingKind): number => workingNow(s)[kind].each;
    for (const kind of BUILDING_KINDS) {
      const s = hive({}, kind);
      const by = kind === 'heart' ? 1.155 : kind === 'dance floor' ? 1.05 : 1.08;
      expect(each(raised(s, { [kind]: 1 }), kind) / each(s, kind), kind).toBeCloseTo(by, 9);
    }
    // With no Heart level raised, a worker makes 0.1 honey a second.
    expect(each(habited(), 'heart')).toBeCloseTo(0.1, 9);
  });

  it('has room for 5 at the first and ×1.36 a level, whole bees, and trains one in 20 s, ÷1.2 a level', () => {
    const at = (n: number) => workingNow(raised(habited(), { lodge: n })).lodge;
    expect([1, 2, 3, 4, 5, 10].map((n) => at(n).room)).toEqual([5, 6, 9, 12, 17, 79]);
    expect(at(1).every).toBeCloseTo(20, 9);
    expect(at(2).every).toBeCloseTo(20 / 1.2, 9);
    expect(workingNow(habited()).lodge.room).toBe(0);
  });

  it('the Heart’s cell strengthens every caste ×1.07 a cell level, and no other cell does (ADR 0036)', () => {
    const s = hive();
    for (const kind of ['nursery', 'lodge', 'armoury'] as const) {
      const at = (cell: string) => workingNow({ ...s, levels: { ...s.levels, [cell]: { level: 2, work: 0 } } })[kind].each / workingNow({ ...s, levels: { ...s.levels, [cell]: { level: 0, work: 0 } } })[kind].each;
      expect(at(HEART), kind).toBeCloseTo(1.07 ** 2, 9);
      expect(at('0,1'), kind).toBe(1);
    }
  });
});

describe('free levels (spec 09, Buildings)', () => {
  /** `state` with `hours` credited on `planet`, which `levelOf` reads its level from. */
  const practised = (state: GameState, planet: Planet, hours: number): GameState => ({ ...state, planetTime: { ...state.planetTime, [planet]: hours * 3600 } });

  it('a planet’s level counts as free levels of its building: its work, its training and its room, and never its price', () => {
    // ♂ at 3 hours: level 3.
    const s = practised(raised(habited(), { armoury: 12 }), 'Mars', 3);
    const plain = raised(habited(), { armoury: 12 });
    expect(workingNow(s).armoury).toMatchObject({ level: 12, free: 3, acts: 15 });
    const fifteen = workingNow(raised(habited(), { armoury: 15 })).armoury;
    expect(workingNow(s).armoury).toMatchObject({ room: fifteen.room, every: fifteen.every, each: fifteen.each });
    expect(row(s, 'armoury').price.eq(row(plain, 'armoury').price)).toBe(true);
    expect(row(s, 'armoury')).toMatchObject({ level: 12, free: 3, own: false });
  });

  it('gives nothing before the first level is raised', () => {
    const s = practised(habited(), 'Mars', 3);
    expect(workingNow(s).armoury).toMatchObject({ free: 0, acts: 0, room: 0 });
    // The row still says what the planet will give.
    expect(row(s, 'armoury')).toMatchObject({ level: 0, free: 3 });
  });

  it('counts half again in a focus session given to the planet, ☉ among them, but never for room', () => {
    const made = practised(raised(habited(), { armoury: 4 }), 'Mars', 1.5);
    const begin = (planet: Planet): GameState => acted(made, { type: 'beginFocus', planet, habit: null, minutes: 50, at: 0 });
    const tending = workingNow(made).armoury;
    expect(tending).toMatchObject({ free: 2, own: false, acts: 6 });
    const own = workingNow(begin('Mars')).armoury;
    expect(own).toMatchObject({ free: 2, own: true, acts: 7, room: tending.room });
    expect(own.each / tending.each).toBeCloseTo(1.08, 9);
    expect(own.every).toBeCloseTo(tending.every / 1.2, 9);
    // Another planet's session leaves it be.
    expect(workingNow(begin('Moon')).armoury).toMatchObject({ own: false, acts: 6 });
    expect([workingNow(begin('Sun')).heart.own, workingNow(begin('Moon')).heart.own]).toEqual([true, false]);
  });
});

describe('the table of levers (ADR 0033)', () => {
  it('has a row for each planet', () => {
    expect(Object.fromEntries(PLANETS.map((p) => [p, buildingOf(p)]))).toEqual({ Sun: 'heart', Venus: 'nursery', Jupiter: 'lodge', Mars: 'armoury', Saturn: 'chandlery', Moon: 'shrine', Mercury: 'dance floor' });
    expect(TRAINED.map(trainerOf)).toEqual(['nursery', 'lodge', 'armoury', 'chandlery', 'shrine', 'dance floor']);
  });

  it('shows a row for each building the hive may raise and no other', () => {
    expect(leverReadout(habited()).map((r) => r.kind)).toEqual(BUILDING_KINDS.filter((k) => k !== 'shrine' && k !== 'dance floor'));
    expect(leverReadout(gamaliel()).map((r) => r.kind)).toEqual(BUILDING_KINDS.filter((k) => k !== 'dance floor'));
    expect(leverReadout(samael(60)).map((r) => r.kind)).toEqual([...BUILDING_KINDS]);
  });
});

describe('a caste’s work before its building stands', () => {
  it('is nothing, and its row reads what the first level makes with its room filled from the workers to spare', () => {
    const s = armed(habited());
    for (const kind of ['nursery', 'lodge', 'armoury'] as const) {
      expect(row(s, kind), kind).toMatchObject({ level: 0, bees: 0, room: 0, nextRoom: 5, now: 0, staff: 5 });
      expect(row(s, kind).next, kind).toBeGreaterThan(0);
    }
    expect(buildersNow(s)).toEqual([]);
    expect(hatchingNow(s)).toBe(hatchingNow(s, 0));
    expect(bees(s)).toEqual({ total: 36, workers: 36, nurses: 0, builders: 0, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 });
  });

  it('makes what the row read once the bees it named are trained, two minutes on (#477)', () => {
    for (const kind of ['nursery', 'lodge', 'armoury'] as const) {
      const s = { ...habited(), honey: D(1e6) };
      const read = row(s, kind);
      const played = advance(acted(s, { type: 'raise', building: kind, at: s.clock ?? 0 }), 120, 'focus');
      expect(row(played, kind).bees, kind).toBe(read.staff);
      expect(row(played, kind).now, kind).toBeCloseTo(read.next, 9);
    }
  });

  it('is read with no more bees than are wanted and the workers to spare can become', () => {
    const s = habited();
    // 12 bees, 5 of them kept workers: 7 to spare.
    const want = (n: number) => ({ ...s, orders: { ...s.orders, wants: { ...s.orders.wants, soldiers: n } } });
    expect(row(want(2), 'armoury').staff).toBe(2);
    expect(row({ ...s, hive: { ...s.hive, brood: 5 } }, 'armoury').staff).toBe(3);
    // None to spare: no gain is promised.
    expect(row({ ...s, hive: { ...s.hive, brood: 1 } }, 'armoury')).toMatchObject({ staff: 0, next: 0 });
  });
});
