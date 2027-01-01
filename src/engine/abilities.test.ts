/** The abilities (spec 09, Pollen and abilities; #486): the offers, and each of the fourteen by its line as the player reads it. */
import { describe, expect, it } from 'vitest';
import { ABILITY_LINE } from '../ui/abilityWords';
import { ABILITIES, advance, bees, broughtBy, classOf, frontWalls, gatheringNow, harvestOrderOf, hatchingNow, HEART, initialState, levelIn, neighbours, offerOf, PAIRS, permits, pollenHere, ratingsOf, shellOf, sphereReadout, strikePlanOf, takesBoth, TUNING, unrestReadout, workingNow, fullShellHold, type AbilityId, type BuildingKind, type GameState, type ShellId } from './engine';
import { acted, habited } from './cadence.test-helper';
import { alsoHeld, broodOf, raised, trained } from './ground.test-helper';
import { swarm } from './swarm';
import { D, toNumber } from './num';

const LEVELS: Readonly<Record<BuildingKind, number>> = { heart: 5, nursery: 5, lodge: 5, armoury: 5, chandlery: 5, shrine: 5, 'dance floor': 5 };
/** A hive on Samael, every building at level 5, with 600 bees, some of each caste, and 1 000 pollen. */
const hive = (shell: ShellId = 'samael'): GameState => {
  const s: GameState = { ...initialState(5, shell), habits: habited().habits, clock: 0 };
  const held = alsoHeld({ ...s, pollen: D(1000), hive: { ...s.hive, ...broodOf(600) } }, '2,0', '1,1', '2,-1', '3,0');
  const levels = Object.fromEntries(Object.entries(LEVELS).map(([k, n]) => [k, n - held.buildings[k as BuildingKind].level]));
  return trained(raised(held, levels), { nurses: 4, builders: 2, soldiers: 12, chandlers: 4, melissae: 8, scouts: 3 });
};
const asIs = (s: GameState): GameState => ({ ...s, orders: { ...s.orders, wants: { ...s.hive.trained } } });
const take = (s: GameState, ability: AbilityId): GameState => acted(s, { type: 'takeAbility', ability, at: 0 });
const played = (s: GameState, seconds: number): GameState => advance(acted(s, { type: 'beginFocus', planet: 'Saturn', habit: null, minutes: null, at: 0 }), seconds, 'focus');
const cell = (s: GameState, key: string, change: object): GameState => ({ ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, ...change } } } });
const beaten = (s: GameState, ...shells: ShellId[]): GameState => ({ ...s, ladder: { ...s.ladder, defeats: shells.map((shell) => ({ shell, vow: 0, credited: 0 })) } });
const s = hive();
const worth = (g: GameState, key: string) => harvestOrderOf(g).find((c) => c.key === key)!.worth;
const at = (g: GameState, key: string) => [...strikePlanOf(g).front, ...strikePlanOf(g).deep].find((c) => c.key === key)!;
const all = (g: GameState) => strikePlanOf(g).front;

describe('an offer', () => {
  const at4 = { ...s, buildings: { ...s.buildings, armoury: { level: 4 } } };

  it('comes at a building’s fifth level raised, free ones not counted, and only where pollen is met', () => {
    expect(offerOf(at4, 'armoury')).toMatchObject({ level: 5, price: 10, reached: false, open: false });
    expect(offerOf({ ...at4, planetTime: { Mars: 1e6 } }, 'armoury')!.reached).toBe(false);
    expect(permits(at4, { type: 'takeAbility', ability: 'rams' })).toEqual({ refused: true });
    expect(offerOf(s, 'armoury')).toMatchObject({ reached: true, open: true, full: false, both: false, pair: [{ ability: 'spearhead', taken: false }, { ability: 'rams', taken: false }] });
    expect(offerOf(hive('gamaliel'), 'armoury')).toBeNull();
  });

  it('costs its pollen, is taken in tending alone, and is never swapped', () => {
    const t = take(s, 'rams');
    expect(toNumber(t.pollen)).toBe(990);
    expect(t.abilities).toEqual(['rams']);
    expect(offerOf(t, 'armoury')!.open).toBe(false);
    for (const ability of PAIRS.armoury) expect(permits(t, { type: 'takeAbility', ability })).toEqual({ refused: true });
    expect(permits({ ...s, pollen: D(9.99) }, { type: 'takeAbility', ability: 'rams' })).toEqual({ refused: true });
    expect(permits(played(s, 1), { type: 'takeAbility', ability: 'rams' })).toEqual({ waits: 'focus' });
  });

  it('waits while the building rises further, and is gone with the hive', () => {
    expect(offerOf(raised(s, { armoury: 7 }), 'armoury')!.open).toBe(true);
    expect(swarm(beaten(take(s, 'rams'), 'samael')).abilities).toEqual([]);
  });

  it('costs three times the one the hive took before it, whichever buildings they are', () => {
    const t = ([['rams', 10], ['broodSong', 30], ['thickWax', 90], ['choir', 270]] as const).reduce((g, [ability, price]) => {
      expect(offerOf(g, 'heart')!.price).toBe(price);
      const next = take(g, ability);
      expect(toNumber(g.pollen) - toNumber(next.pollen)).toBe(price);
      return next;
    }, s);
    expect(permits({ ...t, pollen: D(809) }, { type: 'takeAbility', ability: 'richGround' })).toEqual({ refused: true });
    expect(permits({ ...t, pollen: D(810) }, { type: 'takeAbility', ability: 'richGround' })).toBe(true);
  });

  it('lets both be taken once the planet’s own shell has fallen, the second from level 25', () => {
    const own: [BuildingKind, ShellId][] = [['shrine', 'gamaliel'], ['dance floor', 'samael'], ['nursery', 'aarab-zaraq'], ['heart', 'thagirion'], ['armoury', 'golachab'], ['lodge', 'ghagsheblah'], ['chandlery', 'satariel']];
    expect(sphereReadout(s).map((r) => [r.building, r.shell])).toEqual(own);
    for (const [kind, shell] of own) {
      const t = beaten(s, shell);
      expect(sphereReadout(t).filter((r) => r.held).map((r) => r.building)).toEqual([kind]);
      const [one, other] = PAIRS[kind];
      const had = take(t, one);
      expect(offerOf(had, kind)).toMatchObject({ level: 25, reached: false, open: false, full: false });
      expect(permits({ ...had, buildings: { ...had.buildings, [kind]: { level: 24 } } }, { type: 'takeAbility', ability: other })).toEqual({ refused: true });
      const two = take({ ...had, buildings: { ...had.buildings, [kind]: { level: 25 } } }, other);
      expect(toNumber(two.pollen)).toBe(960);
      expect(offerOf(two, kind)).toMatchObject({ open: false, full: true });
      expect(permits(take(s, one), { type: 'takeAbility', ability: other })).toEqual({ refused: true });
    }
    expect(takesBoth(s, 'Moon')).toBe(false);
    expect(sphereReadout(initialState(5, 'gamaliel'))).toEqual([]);
  });
});

/** Each of the fourteen by its line: what it changes, read and played. */
const DOES: Readonly<Record<AbilityId, readonly [line: string, does: () => void]>> = {
  richGround: [
    'Deposits give half as much honey again',
    () => {
      const d = cell(cell(s, '2,0', { yield: 4 }), '1,1', { yield: 1 });
      expect(worth(take(d, 'richGround'), '2,0') / worth(d, '2,0')).toBeCloseTo(1.5, 9);
      expect(worth(take(d, 'richGround'), '1,1')).toBe(worth(d, '1,1'));
    },
  ],
  openMeadow: [
    'Every cell that is no deposit gives three times the honey',
    () => {
      const d = cell(cell(s, '2,0', { yield: 4 }), '1,1', { yield: 1 });
      expect(worth(take(d, 'openMeadow'), '1,1') / worth(d, '1,1')).toBeCloseTo(3, 9);
      expect(worth(take(d, 'openMeadow'), '2,0')).toBe(worth(d, '2,0'));
    },
  ],
  broodSong: ['Bees hatch a third again as fast', () => expect(hatchingNow(take(s, 'broodSong')) / hatchingNow(s)).toBeCloseTo(4 / 3, 9)],
  quickStudies: [
    'Every building has room for a third more bees, and only a quarter of the hive must stay workers',
    () => {
      const t = take(s, 'quickStudies');
      const whole = TUNING.levers.room * TUNING.levers.roomGrowth ** 4;
      for (const kind of ['nursery', 'lodge', 'armoury', 'chandlery', 'shrine', 'dance floor'] as const) expect([workingNow(s)[kind].room, workingNow(t)[kind].room]).toEqual([Math.floor(whole), Math.floor((whole * 4) / 3 + 1e-9)]);
      // Of twenty bees all wanted elsewhere, eight stay workers, or five.
      const few = { ...s, hive: { ...s.hive, ...broodOf(20) } };
      const stay = (g: GameState) => bees(played(g, 600)).workers / bees(played(g, 600)).total;
      expect(stay(few)).toBeGreaterThanOrEqual(0.4);
      expect(stay(take(few, 'quickStudies'))).toBeGreaterThanOrEqual(0.25);
      expect(stay(take(few, 'quickStudies'))).toBeLessThan(0.3);
    },
  ],
  foundations: [
    'Each level of the Heart’s cell strengthens every caste by 1.5% more',
    () => {
      const high = { ...s, levels: { ...s.levels, [HEART]: { level: 3, work: 0 } } };
      const gives = (g: GameState, kind: BuildingKind) => workingNow({ ...g, levels: { ...g.levels, [HEART]: { level: 4, work: 0 } } })[kind].each / workingNow(g)[kind].each;
      for (const kind of Object.keys(LEVELS) as BuildingKind[]) expect(gives(take(high, 'foundations'), kind) - gives(high, kind), kind).toBeCloseTo(0.015, 9);
    },
  ],
  scaffolding: [
    'A cell taken starts as high as the best of the hive’s beside it',
    () => {
      const key = all(s)[0]!.key;
      const beside = neighbours(shellOf(s), key).filter((k) => s.map.cells[k]?.side === 'hive');
      const ready = { ...cell(s, key, { hold: D(0) }), levels: { [beside[0]!]: { level: 6, work: 0 } } };
      expect(levelIn(played(ready, 1).levels, key)).toBe(0);
      const t = played(take(ready, 'scaffolding'), 1);
      expect(levelIn(t.levels, key)).toBe(6);
      // And no more than that: its walls are as any cell's just taken, with no Work on it.
      expect([t.wax[key], t.groundworks]).toEqual([played(ready, 1).wax[key], {}]);
    },
  ],
  spearhead: [
    'Soldiers strike twice as hard at the first cell of their aim',
    () => {
      // Every bee the front has is on it, and melissae none, so the strike alone is read.
      const few = asIs({ ...s, queen: { ...s.queen, Mars: 6 }, hive: { ...s.hive, trained: { ...s.hive.trained, soldiers: 400, melissae: 0 } } });
      const [was, now] = [all(few), all(take(few, 'spearhead'))];
      expect(now.map((c) => c.key)).toEqual(was.map((c) => c.key));
      const each = (c: (typeof was)[number]) => c.strike / c.edges.reduce((n, e) => n + (Math.min(e.soldiers, e.places) + Math.max(0, e.soldiers - e.places) * TUNING.crowd.does) * e.gives, 0);
      expect(each(now[0]!) / each(was[0]!)).toBeCloseTo(2, 9);
      const next = now.findIndex((c, i) => i > 0 && c.strike > 0 && was[i]!.strike > 0);
      expect(next).toBeGreaterThan(0);
      expect(each(now[next]!)).toBeCloseTo(each(was[next]!), 9);
    },
  ],
  rams: [
    'The hollow’s cells block half as much strike',
    () => {
      const none = { ...s, hive: { ...s.hive, trained: { ...s.hive.trained, melissae: 0 } }, buildings: { ...s.buildings, shrine: { level: 0 } } };
      const turned = Object.keys(s.map.cells).find((k) => ratingsOf(shellOf(s), k).strike === 90 && neighbours(shellOf(s), k).some((n) => classOf(shellOf(s), n) === 'plain'))!;
      const near = alsoHeld(none, ...neighbours(shellOf(s), turned).filter((n) => s.map.cells[n] !== undefined && classOf(shellOf(s), n) === 'plain'));
      // A Veiled cell lets a tenth of strike through, and 55 in a hundred with half its rating left.
      expect(at(take(near, 'rams'), turned).full / at(near, turned).full).toBeCloseTo(5.5, 9);
      const plain = all(none).find((c) => classOf(shellOf(s), c.key) === 'plain')!.key;
      expect(at(take(none, 'rams'), plain).full).toBeCloseTo(at(none, plain).full, 9);
    },
  ],
  thickWax: [
    'Cells hold twice as many walls, and a husk takes a quarter less wax',
    () => {
      const t = take(s, 'thickWax');
      expect(frontWalls(s).map((w) => w.holds)).toEqual(frontWalls(s).map(() => 3));
      expect(frontWalls(t).map((w) => w.holds)).toEqual(frontWalls(s).map(() => 6));
      expect(unrestReadout(t)!.takes / unrestReadout(s)!.takes).toBeCloseTo(0.75, 3);
      // A husk that lands takes that much off the cell it strikes.
      const key = frontWalls(t)[0]!.key;
      const struck = (g: GameState) => ({ ...asIs({ ...g, hive: { ...g.hive, trained: { ...g.hive.trained, chandlers: 0 } } }), wax: { [key]: 1e6 }, husks: { ...g.husks, next: 1e9, flying: [{ target: key, left: 1 }] } });
      const lost = (g: GameState) => 1e6 - played(struck(g), 1).wax[key]!;
      expect(lost(t) / lost(s)).toBeCloseTo(0.75, 3);
      // And the chandlers lay to all six.
      const laid = played({ ...t, queen: { ...t.queen, Saturn: 9 }, honey: D(1e12), hive: { ...t.hive, trained: { ...t.hive.trained, chandlers: 200 } }, buildings: { ...t.buildings, chandlery: { level: 60 } }, husks: { ...t.husks, next: 1e9 } }, 60);
      expect(frontWalls(laid).every((w) => w.full === 6)).toBe(true);
    },
  ],
  burningWax: [
    'A husk that dies on wax burns an eighth off the hold of each of the hollow’s cells beside it',
    () => {
      const key = frontWalls(s)[0]!.key;
      const idle = asIs({ ...s, hive: { ...s.hive, trained: { ...s.hive.trained, soldiers: 0, melissae: 0 } } });
      const struck = (g: GameState, wax: number) => played({ ...g, wax: { [key]: wax }, husks: { ...g.husks, next: 1e9, flying: [{ target: key, left: 1 }] } }, 1);
      const beside = neighbours(shellOf(s), key).filter((k) => s.map.cells[k]?.side === 'shell');
      expect(beside.length).toBeGreaterThan(0);
      const share = (g: GameState, k: string) => g.map.cells[k]!.hold.div(fullShellHold(shellOf(s), k)).toNumber();
      const burnt = struck(take(idle, 'burningWax'), 1e6);
      for (const k of beside) expect([share(burnt, k), share(struck(idle, 1e6), k)]).toEqual([expect.closeTo(7 / 8, 9), 1]);
      // One that takes the cell burns nothing.
      const lost = struck(take(idle, 'burningWax'), 0);
      expect(lost.map.cells[key]!.side).toBe('shell');
      for (const k of beside) expect(share(lost, k)).toBe(1);
    },
  ],
  choir: [
    'Melissae crowding a cell do half the work, not a quarter',
    () => {
      const one = asIs({ ...s, queen: { ...s.queen, Moon: 6 }, hive: { ...s.hive, trained: { ...s.hive.trained, soldiers: 0, melissae: 400 } } });
      const crowded = (g: GameState) => [...strikePlanOf(g).front, ...strikePlanOf(g).deep].find((c) => c.melissae > TUNING.places.melissae)!;
      const [was, now] = [crowded(one), crowded(take(one, 'choir'))];
      expect(now.melissae).toBe(was.melissae);
      const over = was.melissae - 8;
      expect(now.magic / was.magic).toBeCloseTo((8 + over / 2) / (8 + over / 4), 9);
    },
  ],
  unveiling: [
    'Where melissae work, the hollow’s cells block no strike',
    () => {
      const shell = shellOf(s);
      const turned = Object.keys(s.map.cells).find((k) => ratingsOf(shell, k).strike === 90 && neighbours(shell, k).some((n) => classOf(shell, n) === 'plain'))!;
      const strong = { ...s, queen: { ...s.queen, Mars: 9, Moon: 9 }, hive: { ...s.hive, trained: { ...s.hive.trained, soldiers: 400, melissae: 100 } } };
      const near = alsoHeld(strong, ...neighbours(shell, turned).filter((n) => s.map.cells[n] !== undefined && classOf(shell, n) === 'plain'));
      const each = (g: GameState) => at(g, turned).strike / at(g, turned).edges.reduce((n, e) => n + (Math.min(e.soldiers, e.places) + Math.max(0, e.soldiers - e.places) * TUNING.crowd.does) * e.gives, 0);
      expect(at(take(near, 'unveiling'), turned).melissae).toBeGreaterThan(0);
      expect(each(take(near, 'unveiling')) / each(near)).toBeCloseTo(10, 9);
      // With no melissa there it turns strike as ever.
      const alone = { ...near, hive: { ...near.hive, trained: { ...near.hive.trained, melissae: 0 } } };
      expect(each(take(alone, 'unveiling'))).toBeCloseTo(each(alone), 9);
    },
  ],
  fullBaskets: [
    'Scouts bring three times the pollen, and a pollen cell taken pays three times as much',
    () => {
      const t = take(s, 'fullBaskets');
      expect(broughtBy(gatheringNow(t)) / broughtBy(gatheringNow(s))).toBeCloseTo(3, 9);
      const flowers = pollenHere(s);
      const key = [...flowers.keys()].find((k) => neighbours(shellOf(s), k).some((n) => s.map.cells[n]?.side === 'shell' && !flowers.has(n)))!;
      const ready = (g: GameState) => cell(alsoHeld({ ...g, hive: { ...g.hive, trained: { ...g.hive.trained, scouts: 0 } }, orders: { ...g.orders, wants: { ...g.orders.wants, scouts: 0 } } }, neighbours(shellOf(s), key).find((n) => s.map.cells[n]?.side === 'shell' && !flowers.has(n))!), key, { hold: D(0) });
      const won = (g: GameState) => toNumber(played(ready(g), 1).pollen) - toNumber(g.pollen);
      expect(won(s)).toBeCloseTo(flowers.get(key)!, 6);
      expect(won(t)).toBeCloseTo(3 * flowers.get(key)!, 6);
    },
  ],
  waggleDance: [
    'Soldiers and melissae work twice as hard on a cell where scouts are',
    () => {
      const flower = [...pollenHere(s).keys()].find((k) => neighbours(shellOf(s), k).some((n) => s.map.cells[n]?.side === 'shell' && !pollenHere(s).has(n)))!;
      const near = asIs(alsoHeld(s, neighbours(shellOf(s), flower).find((n) => s.map.cells[n]?.side === 'shell' && !pollenHere(s).has(n))!));
      const many = { ...near, hive: { ...near.hive, trained: { ...near.hive.trained, scouts: 30 } } };
      const on = new Set(gatheringNow(many).map((g) => g.key));
      expect(on.has(flower)).toBe(true);
      const [was, now] = [all(many), all(take(many, 'waggleDance'))];
      for (const c of was) expect(now.find((d) => d.key === c.key)!.full / c.full, c.key).toBeCloseTo(on.has(c.key) ? 2 : 1, 9);
      // A second played reads as much: the cell falls by what is read of it.
      const t = take(many, 'waggleDance');
      const c = [...strikePlanOf(t).front].find((x) => on.has(x.key) && x.strike + x.magic > 0);
      if (c !== undefined) expect(t.map.cells[c.key]!.hold.sub(played(t, 1).map.cells[c.key]!.hold).toNumber()).toBeCloseTo(Math.min(t.map.cells[c.key]!.hold.toNumber(), c.strike + c.magic), 3);
    },
  ],
};

describe('each ability does what its line says', () => {
  it('has a line for every one', () => expect(Object.keys(DOES)).toEqual([...ABILITIES]));
  for (const ability of ABILITIES) {
    const [line, does] = DOES[ability];
    it(`${ability}: ${line}`, () => {
      expect(ABILITY_LINE[ability]).toBe(line);
      does();
    });
  }

  it('plays as it reads, with all fourteen at once', () => {
    const own = beaten(s, 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'satariel');
    const grown = { ...own, pollen: D(1e9), buildings: Object.fromEntries(Object.keys(own.buildings).map((k) => [k, { level: TUNING.abilities.second }])) as GameState['buildings'] };
    const t = asIs(ABILITIES.reduce(take, grown));
    const plan = strikePlanOf(t);
    const next = played(t, 1);
    for (const c of [...plan.front, ...plan.deep].filter((x) => x.strike + x.magic > 0 && next.map.cells[x.key]!.side === 'shell')) {
      const full = fullShellHold(shellOf(t), c.key).toNumber();
      const left = Math.max(0, t.map.cells[c.key]!.hold.toNumber() - c.strike - c.magic);
      expect(next.map.cells[c.key]!.hold.toNumber(), c.key).toBeCloseTo(left > 0 ? Math.min(full, left + c.recovery) : 0, 6);
    }
  });
});
