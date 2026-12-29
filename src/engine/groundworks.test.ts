/** The Works (spec 09, Works; ADR 0039; #536): ordering one, building it, what each does, and losing it. */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, bees, buildersNow, cellHoneyRate, cellWork, distance, frontPlaces, groundPlaces, HEART, layingNow, neighbours, permits, returnReport, shellOf, strikePlanOf, strikes, swarm, workBuilt, workOn, worksHere, worksOf, worksAs, workSeconds, workAsks, type GameState, type WorkKind } from './engine';
import { D } from './num';
import { acted, habited } from './cadence.test-helper';
import { alsoHeld, crafted, held, raised, trained } from './ground.test-helper';

/** Lilith with two rings of ground and the Lodge at `lodge`. */
const hive = (lodge = 3, brood = 60): GameState => raised(alsoHeld(crafted({}, brood), '2,0', '1,1', '2,-1'), { lodge });
const order = (s: GameState, cell: string, kind: WorkKind): GameState => acted(s, { type: 'orderWork', cell, kind, at: s.clock ?? 0 });
/** `s` with `kind` standing on `cell`, set by hand. */
const stands = (s: GameState, cell: string, kind: WorkKind): GameState => ({ ...s, groundworks: { ...s.groundworks, [cell]: { kind, work: 0, stands: true } } });
const focusing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'focus' } });

describe('ordering a Work', () => {
  it('allows one for every three levels raised of the Lodge, those under way counted', () => {
    expect([0, 2, 3, 5, 6, 12].map((l) => worksOf(hive(l)).may)).toEqual([0, 0, 1, 1, 2, 4]);
    expect(permits(hive(2), { type: 'orderWork', cell: '1,0', kind: 'granary' })).toEqual({ refused: true });
    const one = order(hive(3), '1,0', 'granary');
    expect(workOn(one, '1,0')).toEqual({ kind: 'granary', work: 0, stands: false });
    expect(permits(one, { type: 'orderWork', cell: '2,0', kind: 'onager' })).toEqual({ refused: true });
    // Another in its place is not one more.
    expect(workOn(order(one, '1,0', 'onager'), '1,0')?.kind).toBe('onager');
  });

  it('counts no free level', () => {
    const s = { ...hive(3), planetTime: { Jupiter: 1e6 } };
    expect(worksOf(s).may).toBe(1);
  });

  it('is on a held cell but the Heart, in tending only', () => {
    const s = hive(6);
    const unheld = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell')!;
    for (const cell of [HEART, unheld, 'nowhere']) expect(permits(s, { type: 'orderWork', cell, kind: 'granary' }), cell).toEqual({ refused: true });
    expect(permits(focusing(s), { type: 'orderWork', cell: '1,0', kind: 'granary' })).toEqual({ waits: 'focus' });
  });

  it('offers a Trench only where there are surges, a Spire and an Obelisk only where magic is met', () => {
    expect(worksHere(crafted({}, 20, 'propylaia'))).toEqual(['granary', 'gatehouse', 'onager']);
    expect(worksHere(hive())).toEqual(['granary', 'gatehouse', 'onager', 'trench']);
    expect(worksHere(crafted({}, 20, 'gamaliel'))).toEqual(['granary', 'gatehouse', 'onager', 'trench', 'spire', 'obelisk']);
  });

  it('is taken down at once, and its place is free again', () => {
    const s = acted(stands(hive(3), '1,0', 'granary'), { type: 'takeWorkDown', cell: '1,0', at: 0 });
    expect(s.groundworks).toEqual({});
    expect(permits(s, { type: 'takeWorkDown', cell: '1,0' })).toEqual({ refused: true });
    expect(permits(s, { type: 'orderWork', cell: '2,0', kind: 'onager' })).toBe(true);
  });
});

/** `s` wanting no more builders than it has. */
const asIs = (s: GameState): GameState => ({ ...s, orders: { ...s.orders, wants: { nurses: 0, builders: s.hive.trained.builders, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 } } });

describe('building a Work', () => {
  it('comes before every level the builders would raise, and asks twice what the next one does', () => {
    const s = order(trained(hive(3), { builders: 2 }), '1,0', 'granary');
    expect(buildersNow(s).map((b) => b.key)).toEqual(['1,0']);
    expect(workAsks(0)).toBe(2 * cellWork(0));
    expect(workSeconds(s, '1,0')).toBeCloseTo(workAsks(0) / buildersNow(s)[0]!.rate, 9);
  });

  it('stands once its work is done, the cell’s level waiting meanwhile, and the report says so', () => {
    const s = asIs(order(trained(hive(3), { builders: 2 }), '1,0', 'granary'));
    const seconds = Math.ceil(workSeconds(s, '1,0')!);
    const nearly = advance(focusing(s), seconds - 2, 'focus');
    expect(workBuilt(nearly, '1,0')).toBeGreaterThan(0.9);
    expect(nearly.levels['1,0'] ?? { level: 0, work: 0 }).toEqual({ level: 0, work: 0 });
    const done = advance(nearly, 3, 'focus');
    expect(workOn(done, '1,0')).toEqual({ kind: 'granary', work: 0, stands: true });
    expect(done.hive.tally.works).toBe(1);
  });

  it('is counted in the return report', () => {
    let s = trained(order({ ...hive(3), habits: habited().habits, clock: 0 }, '1,0', 'granary'), { builders: 40 });
    s = acted(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
    s = acted(advanceTo(s, 25 * 60_000), { type: 'endFocus', at: 25 * 60_000 });
    expect(returnReport(s).find((l) => l.kind === 'works')).toMatchObject({ name: 'Works', value: '+1', detail: 'built' });
  });
});

describe('what a Work does', () => {
  it('Granary: eight more workers have a place there, and those crowding do half', () => {
    const s = hive(3, 400);
    const at = stands(s, '1,0', 'granary');
    expect(groundPlaces(at)).toBe(groundPlaces(s) + 8);
    expect(cellHoneyRate(at, '1,0').toNumber()).toBeGreaterThan(1.7 * cellHoneyRate(s, '1,0').toNumber());
    expect(worksAs(16, 12, 0.5)).toBe(14);
  });

  it('Gatehouse: twice as many soldiers have a place at each of its edges, and those crowding do half', () => {
    const s = trained(hive(3, 4000), { soldiers: 900 });
    const from = strikePlanOf(s).front.find((c) => c.strike > 0)!.edges[0]!.from;
    const gate = stands(s, from, 'gatehouse');
    const edges = strikePlanOf(gate).front.flatMap((c) => c.edges);
    for (const e of edges) expect([e.places, e.does], e.from).toEqual(e.from === from ? [8, 0.5] : [4, 0.25]);
    expect(frontPlaces(gate)).toBe(strikePlanOf(gate).places);
    const all = (x: GameState): number => Object.values(strikes(x)).reduce((n, v) => n + v, 0);
    expect(all(gate)).toBeGreaterThan(1.1 * all(s));
  });

  it('Onager: soldiers there strike cells two away too, past the front and from behind it', () => {
    const s = trained(raised(hive(3, 4000), { armoury: 30 }), { soldiers: 900 });
    const from = strikePlanOf(s).front.find((c) => c.strike > 0)!.edges[0]!.from;
    const shell = shellOf(s);
    const far = (x: GameState) => strikePlanOf(x).deep.filter((c) => c.edges.length > 0);
    expect(far(s)).toEqual([]);
    const thrown = stands(s, from, 'onager');
    expect(far(thrown).length).toBeGreaterThan(0);
    for (const c of far(thrown)) {
      expect(c.edges.map((e) => e.from), c.key).toEqual([from]);
      expect(distance(shell, from, c.key), c.key).toBe(2);
      expect(s.map.cells[c.key]!.side, c.key).toBe('shell');
    }
    expect(frontPlaces(thrown)).toBe(strikePlanOf(thrown).places);
    expect(strikePlanOf(thrown).places).toBeGreaterThan(strikePlanOf(s).places);
    const [key, strike] = Object.entries(strikes(thrown)).find(([k]) => far(thrown).some((c) => c.key === k))!;
    // What it wears there lasts, and the cell is the shell's until the hive touches it.
    const worn = advance(focusing(thrown), 1, 'focus');
    expect(worn.map.cells[key]!.hold.toNumber()).toBeLessThan(s.map.cells[key]!.hold.toNumber());
    expect(strike).toBeGreaterThan(0);
    const open = { ...thrown, map: { ...thrown.map, cells: { ...thrown.map.cells, [key]: { ...thrown.map.cells[key]!, hold: D(1e-6) } } } };
    const after = advance(focusing(open), 1, 'focus').map.cells[key]!;
    expect([after.side, after.hold.toNumber()]).toEqual(['shell', 0]);
    // One with no cell of the shell's beside it still reaches the front.
    const behind = Object.keys(s.map.cells).find((k) => k !== HEART && s.map.cells[k]!.side === 'hive' && neighbours(shell, k).every((n) => s.map.cells[n]?.side !== 'shell'));
    if (behind !== undefined) expect(strikePlanOf(stands(s, behind, 'onager')).front.some((c) => c.edges.some((e) => e.from === behind))).toBe(true);
  });

  it('Obelisk: magic is half again as strong within two cells of it, and two don’t stack', () => {
    const s = trained(raised(crafted({}, 200, 'gamaliel'), { shrine: 30 }), { melissae: 40 });
    const shell = shellOf(s);
    const at = strikePlanOf(s).front[0]!.edges[0]!.from;
    const other = neighbours(shell, at).find((k) => s.map.cells[k]?.side === 'hive' && k !== HEART)!;
    const by = (x: GameState) => new Map([...strikePlanOf(x).front, ...strikePlanOf(x).deep].map((c) => [c.key, c.magic / Math.max(1, c.melissae)]));
    const [plain, one, two] = [by(s), by(stands(s, at, 'obelisk')), by(stands(stands(s, at, 'obelisk'), other, 'obelisk'))];
    let near = 0;
    for (const [key, magic] of plain) {
      if (magic === 0 || (one.get(key) ?? 0) === 0) continue;
      const within = distance(shell, at, key) <= 2;
      if (within) near++;
      expect(one.get(key)! / magic, key).toBeCloseTo(within ? 1.5 : 1, 1);
      if (within && (two.get(key) ?? 0) > 0) expect(two.get(key)! / magic, key).toBeCloseTo(1.5, 1);
    }
    expect(near).toBeGreaterThan(0);
  });

  it('Trench: wax is laid there twice as fast', () => {
    const s = trained(hive(3), { chandlers: 3 });
    const { key, rate } = layingNow(s)[0]!;
    expect(layingNow(stands(s, key, 'trench')).find((l) => l.key === key)!.rate).toBeCloseTo(2 * rate, 9);
  });

  it('Spire: melissae reach a cell deeper from it', () => {
    const s = trained(crafted({}, 200, 'gamaliel'), { melissae: 40 });
    const edge = strikePlanOf(s).front[0]!.edges[0]!.from;
    const deep = (x: GameState): string[] => strikePlanOf(x).deep.map((c) => c.key);
    const more = deep(stands(s, edge, 'spire')).filter((k) => !deep(s).includes(k));
    expect(more.length).toBeGreaterThan(0);
    // Each is beside one the hive reached already, and the shell's.
    for (const k of more) expect(neighbours(shellOf(s), k).some((n) => deep(s).includes(n)), k).toBe(true);
    expect(deep(stands(s, edge, 'spire'))).toEqual(expect.arrayContaining(deep(s)));
  });

  it('does nothing while it is being built', () => {
    const s = hive(3);
    expect(groundPlaces(order(s, '1,0', 'granary'))).toBe(groundPlaces(s));
  });
});

describe('losing a Work', () => {
  it('goes with its cell, and no other', () => {
    const s = stands(stands(hive(6), '2,0', 'gatehouse'), '1,0', 'granary');
    // No wax, and a husk about to land.
    const hit = advance(focusing({ ...s, wax: {}, husks: { ...s.husks, flying: [{ target: '2,0', left: 1 }] } }), 1, 'focus');
    expect(held(hit)).not.toContain('2,0');
    expect(Object.keys(hit.groundworks)).toEqual(['1,0']);
  });

  it('goes at the swarm', () => {
    const s = stands({ ...hive(6), ladder: { ...hive(6).ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 1 }] } }, '1,0', 'granary');
    expect(swarm(s).groundworks).toEqual({});
  });

  it('plays the same in one long advance as in many short ones', () => {
    const s = focusing(trained(order(order(hive(6), '2,0', 'onager'), '1,0', 'granary'), { builders: 6, soldiers: 8 }));
    const long = advance(s, 900, 'focus');
    let short = s;
    for (let i = 0; i < 90; i++) short = advance(short, 10, 'focus');
    expect(short.groundworks).toEqual(long.groundworks);
    expect(bees(short)).toEqual(bees(long));
    expect(short.levels).toEqual(long.levels);
  });
});
