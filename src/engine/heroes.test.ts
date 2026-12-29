/** The Heroes (spec 09, Heroes; ADR 0039; #537): choosing one, setting each Hero ability off in each of its forms, and its cooldown. */
import { describe, expect, it } from 'vitest';
import { advance, bees, distance, fullShellHold, harvestOrderOf, hatchingNow, HEART, heartOf, honeyRate, initialState, layingNow, magics, neighbours, nextWorkAt, permits, posts, shellOf, shellRecoveryOn, slotReadouts, strikePlanOf, strikes, swarm, TUNING, unrestReadout, workingNow, workSeconds, worksOf, HERO_ABILITIES, type Form, type GameState, type HeroAbilityId, type HeroId, type HeroSlot, type WorkKind } from './engine';
import { D } from './num';
import { acted } from './cadence.test-helper';
import { allWon } from './heroes.test-helper';
import { alsoHeld, armed, crafted, held, raised, trained } from './ground.test-helper';

const MIN = 60;
const focusing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'focus' } });
/** Propylaia's gate opened, so Heroes are met, and each won and grown in full. */
const opened = (s: GameState): GameState => ({ ...allWon(s), ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 0 }] } });
/** Lilith with two rings of ground, wanting no more bees of a caste than it has. */
const ground = (brood = 200): GameState => opened(alsoHeld(crafted({}, brood), '2,0', '1,1', '2,-1'));
const asIs = (s: GameState): GameState => ({ ...s, orders: { ...s.orders, wants: { ...s.hive.trained } } });
const HERO_OF = Object.fromEntries((Object.entries(HERO_ABILITIES) as [HeroId, readonly HeroAbilityId[]][]).flatMap(([h, all]) => all.map((a) => [a, h]))) as Record<HeroAbilityId, HeroId>;
/** The slots of `ability`'s Hero with it first, in `form`. */
const slotsOf = (ability: HeroAbilityId, form: Form): HeroSlot[] => [{ ability, form }, { ability: HERO_ABILITIES[HERO_OF[ability]].find((a) => a !== ability)!, form: 'plain' }];
/** `s` led by `ability`'s Hero, with it in `form`. */
const led = (s: GameState, ability: HeroAbilityId, form: Form = 'plain'): GameState => acted(s, { type: 'lead', hero: HERO_OF[ability], slots: slotsOf(ability, form), at: 0 });
/** `s` so led, with `ability` set off on `cells`. */
const off = (s: GameState, ability: HeroAbilityId, form: Form = 'plain', ...cells: string[]): GameState =>
  (cells.length === 0 ? [null] : cells).reduce<GameState>((t, cell) => acted(t, { type: 'setOff', ability, cell, at: 0 }), led(s, ability, form));
const reads = (s: GameState, ability: HeroAbilityId) => slotReadouts(s).find((r) => r.ability === ability)!;
/** `s` played `minutes` of focus. */
const after = (s: GameState, minutes: number): GameState => advance(focusing(s), minutes * MIN, 'focus');
const sum = (of: Readonly<Record<string, number>>): number => Object.values(of).reduce((n, x) => n + x, 0);
/** The minutes `ability` acts, by playing until it no longer does. */
const lasts = (s: GameState, ability: HeroAbilityId): number => reads(s, ability).acts / MIN;

describe('choosing a Hero', () => {
  const s = ground();
  it('is offered once the gate is passed, in tending, with one ability or more of its own in its slots', () => {
    const slots = slotsOf('warCry', 'plain');
    expect(permits(initialState(0, 'lilith'), { type: 'lead', hero: 'warrior', slots })).toEqual({ refused: true });
    expect(permits(s, { type: 'lead', hero: 'warrior', slots })).toBe(true);
    expect(permits(focusing(s), { type: 'lead', hero: 'warrior', slots })).toEqual({ waits: 'focus' });
    for (const wrong of [[], [slots[0]!, slots[0]!], slotsOf('stillness', 'plain')]) expect(permits(s, { type: 'lead', hero: 'warrior', slots: wrong })).toEqual({ refused: true });
  });

  it('may be another until the hive has played, and one under way with none may take one', () => {
    const one = led(s, 'warCry');
    expect(permits(one, { type: 'lead', hero: 'architect', slots: slotsOf('keystone', 'first') })).toBe(true);
    const played = after(one, 1);
    expect(permits({ ...played, session: s.session }, { type: 'lead', hero: 'architect', slots: slotsOf('keystone', 'first') })).toEqual({ refused: true });
    expect(permits({ ...after(s, 1), session: s.session }, { type: 'lead', hero: 'architect', slots: slotsOf('keystone', 'first') })).toBe(true);
  });

  it('gives a Matriarch’s hive half as many bees again, and takes them back with another chosen', () => {
    const start = TUNING.played.lilith?.start?.bees ?? TUNING.brood.start;
    const one = led(s, 'stillness');
    expect(one.hive.brood).toBe(s.hive.brood + start / 2);
    expect(led(one, 'warCry').hive.brood).toBe(s.hive.brood);
  });

  it('leads the next hive too, every ability ready', () => {
    const open = { ...off(s, 'stillness'), ladder: { ...s.ladder, defeats: [{ shell: 'propylaia' as const, vows: {}, credited: 0 }, { shell: 'lilith' as const, vows: {}, credited: 0 }] } };
    const next = swarm(open);
    expect(next.ladder.shell).not.toBe('lilith');
    expect(next.hero).toEqual({ ...led(s, 'stillness').hero });
    expect(next.hive.brood).toBeCloseTo(swarm({ ...open, hero: null }).hive.brood * 1.5, 9);
  });
});

describe('setting one off', () => {
  const s = off(trained(ground(), { soldiers: 8 }), 'warCry');
  it('is in tending only, and acts from the first second played', () => {
    expect(permits(focusing(led(ground(), 'warCry')), { type: 'setOff', ability: 'warCry', cell: null })).toEqual({ waits: 'focus' });
    expect(reads(s, 'warCry')).toMatchObject({ ready: false, acts: 10 * MIN, wait: 100 * MIN });
    expect(reads(after(s, 1), 'warCry').acts).toBe(9 * MIN);
    expect(reads(after(s, 10), 'warCry').acts).toBe(0);
  });

  it('costs 50 minutes of focus aimed at a cell and 100 for any other, and then may be set off again', () => {
    expect(reads(off(ground(), 'sanctuary', 'plain', '2,0'), 'sanctuary').wait).toBe(50 * MIN);
    const waited = { ...after(asIs({ ...s, hero: { ...s.hero!, id: 'warrior' } }), 99), session: s.session };
    const cut = waited.hive.cellsTaken * 5 * MIN;
    expect(reads(waited, 'warCry').wait).toBeCloseTo(Math.max(0, MIN - cut), 6);
    expect(permits({ ...after(waited, 2), session: s.session }, { type: 'setOff', ability: 'warCry', cell: null })).toBe(true);
  });

  it('acts through a breather in the hive’s own time, while its cooldown waits for focus', () => {
    const breather = advance({ ...s, session: { ...s.session, mode: 'breather' }, breather: { length: 600, elapsed: 0 } as GameState['breather'] }, 60, 'breather');
    expect(breather.hive.played).toBe(60 * TUNING.breather);
    expect(reads(breather, 'warCry')).toMatchObject({ acts: 10 * MIN - 60 * TUNING.breather, wait: 100 * MIN - breather.hive.cellsTaken * 5 * MIN });
  });

  it('plays the same in one long stretch as in many short ones', () => {
    const long = after(s, 12);
    let short = focusing(s);
    for (let i = 0; i < 36; i++) short = advance(short, 20, 'focus');
    expect(short.hive).toEqual(long.hive);
    expect(short.hero!.uses.warCry!.wait).toBeCloseTo(long.hero!.uses.warCry!.wait, 6);
  });

  it('is aimed at a cell it can do something on, and one that isn’t takes none', () => {
    const refused = { refused: true };
    const at = (ability: HeroAbilityId, cell: string | null, of = ground()) => permits(led(of, ability), { type: 'setOff', ability, cell });
    const shells = Object.keys(ground().map.cells).find((k) => ground().map.cells[k]!.side === 'shell')!;
    expect([at('quarry', shells), at('quarry', '1,0'), at('quarry', null)]).toEqual([true, refused, refused]);
    // No husk strikes the Heart or a cell beside it.
    expect([at('sanctuary', '2,0'), at('sanctuary', '1,0'), at('sanctuary', HEART)]).toEqual([true, refused, refused]);
    expect([at('movingDay', null), at('movingDay', '1,0')]).toEqual([true, refused]);
    const work = { ...ground(), groundworks: { '1,0': { kind: 'granary' as const, work: 0, stands: true }, '0,1': { kind: 'onager' as const, work: 3, stands: false } } };
    expect([at('keystone', '1,0', work), at('keystone', '0,1', work)]).toEqual([true, refused]);
    expect([at('warCry', null), at('warCry', '1,0')]).toEqual([true, refused]);
  });
});

describe('the Warrior', () => {
  const s = armed(asIs(trained(ground(), { soldiers: 40 })));
  it('takes five minutes off its cooldowns with each cell taken', () => {
    const played = after(off(s, 'warCry'), 5);
    expect(played.hive.cellsTaken).toBeGreaterThan(0);
    expect(reads(played, 'warCry').wait).toBeCloseTo((100 - 5 - 5 * played.hive.cellsTaken) * MIN, 6);
  });

  it.each([['plain', 2, 10], ['first', 2, 20], ['second', 3, 5]] as const)('War cry, %s: soldiers strike × %d for %d minutes', (form, by, minutes) => {
    const t = off(s, 'warCry', form);
    const each = (g: GameState) => strikePlanOf(g).front[0]!.full;
    expect(each(t) / each(s)).toBeCloseTo(by, 9);
    expect(lasts(t, 'warCry')).toBe(minutes);
  });

  const cell = strikePlanOf(s).front.at(-1)!.key;
  it('Quarry: the cell takes double, strike and magic, for 25 minutes', () => {
    const t = off(s, 'quarry', 'plain', cell);
    const full = (g: GameState) => strikePlanOf(g).front.find((c) => c.key === cell)!.full;
    expect(full(t)).toBeCloseTo(2 * full(s), 9);
    expect(lasts(t, 'quarry')).toBe(25);
    const magic = trained(opened(crafted({}, 60, 'gamaliel')), { melissae: 8 });
    const key = strikePlanOf(magic).front[0]!.key;
    // What gets through with every place taken: the strike and the magic.
    const both = (g: GameState) => strikePlanOf(g).front.find((c) => c.key === key)!.full;
    expect(both(off(magic, 'quarry', 'plain', key))).toBeCloseTo(2 * both(magic), 9);
  });

  it('Quarry, first: the cell doesn’t heal', () => {
    expect(shellRecoveryOn(off(s, 'quarry', 'plain', cell), cell)).toBeGreaterThan(0);
    const t = off(s, 'quarry', 'first', cell);
    expect(shellRecoveryOn(t, cell)).toBe(0);
    // Played too: a cell worn and left alone stays as worn.
    const far = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && !strikePlanOf(s).front.some((c) => c.key === k)).at(-1)!;
    const worn = { ...s, map: { ...s.map, cells: { ...s.map.cells, [far]: { ...s.map.cells[far]!, hold: fullShellHold(shellOf(s), far).div(2) } } } };
    const hold = (g: GameState) => after(g, 1).map.cells[far]!.hold.toNumber();
    expect(hold(off(worn, 'quarry', 'first', far))).toBe(worn.map.cells[far]!.hold.toNumber());
    expect(hold(worn)).toBeGreaterThan(worn.map.cells[far]!.hold.toNumber());
  });

  it('Quarry: over once its cell falls, or in its second form moves on to the shell’s next cell', () => {
    const lead = strikePlanOf(s).lead!;
    const until = (g: GameState): GameState => {
      let t = focusing(g);
      for (let i = 0; i < 1200 && t.map.cells[lead]!.side === 'shell'; i++) t = advance(t, 1, 'focus');
      return t;
    };
    const plain = until(off(s, 'quarry', 'plain', lead));
    expect(plain.map.cells[lead]!.side).toBe('hive');
    expect(reads(plain, 'quarry')).toMatchObject({ acts: 0, cells: [] });
    const on = until(off(s, 'quarry', 'second', lead));
    const next = reads(on, 'quarry').cells[0]!;
    expect(on.map.cells[next]!.side).toBe('shell');
    expect(neighbours(shellOf(on), lead)).toContain(next);
    expect(reads(on, 'quarry').acts).toBe(25 * MIN - on.hive.played);
  });

  it.each([['plain', 10, false], ['first', 20, false], ['second', 10, true]] as const)('Charge, %s: soldiers crowding strike in full for %d minutes, and melissae: %s', (form, minutes, both) => {
    const crowded = trained(s, { soldiers: 200 });
    const [is, was] = [off(crowded, 'charge', form), crowded];
    const at = strikePlanOf(is).front.find((c) => c.edges.some((e) => e.soldiers > e.places))!;
    const before = strikePlanOf(was).front.find((c) => c.key === at.key)!;
    expect(at.strike).toBeGreaterThan(before.strike);
    // Every soldier there strikes as one in its place does.
    expect(at.strike / at.edges.reduce((n, e) => n + e.soldiers * e.gives, 0)).toBeCloseTo(before.full / before.edges.reduce((n, e) => n + e.places * e.gives, 0), 9);
    expect(lasts(is, 'charge')).toBe(minutes);
    const magic = trained(opened(crafted({}, 200, 'gamaliel')), { melissae: 100 });
    expect(sum(magics(off(magic, 'charge', form))) > sum(magics(magic))).toBe(both);
  });
});

describe('the Architect', () => {
  const s = asIs(trained(raised(ground(), { lodge: 3 }), { builders: 12 }));
  const order = (g: GameState, cell = '1,0'): GameState => acted(g, { type: 'orderWork', cell, kind: 'granary', at: 0 });
  it('may have two Works more than the Lodge allows, and builds one no faster', () => {
    const mine = led(s, 'sanctuary');
    expect([worksOf(s).may, worksOf(mine).may]).toEqual([1, 3]);
    expect([nextWorkAt(s), nextWorkAt(mine)]).toEqual([6, 6]);
    expect([s, mine].map((g) => permits(order(g), { type: 'orderWork', cell: '0,1', kind: 'granary' }) === true)).toEqual([false, true]);
    expect(workSeconds(order(mine), '1,0')).toBeCloseTo(workSeconds(order(s), '1,0')!, 9);
  });

  /** `g` with a husk about to strike each held cell a husk may, none waxed. */
  const struck = (g: GameState): GameState => ({ ...g, husks: { ...g.husks, next: 1e6, flying: ['2,0', '1,1', '2,-1'].map((target) => ({ target, left: 1 })) } });
  it.each([['plain', 25, ['2,0']], ['first', 25, ['1,1', '2,-1', '2,0']], ['second', 50, ['2,0']]] as const)('Sanctuary, %s: for %d minutes no husk takes the cell', (form, minutes, safe) => {
    expect(held(after(struck(s), 0.05))).not.toContain('2,0');
    const t = off(s, 'sanctuary', form, '2,0');
    expect(lasts(t, 'sanctuary')).toBe(minutes);
    const played = after(struck(t), 0.05);
    expect(['1,1', '2,-1', '2,0'].filter((k) => held(played).includes(k))).toEqual(safe);
  });

  it('Sanctuary costs no wax', () => {
    const waxed = { ...struck(off(s, 'sanctuary', 'plain', '2,0')), wax: { '2,0': 1e4 } };
    expect(after(waxed, 0.05).wax['2,0']).toBe(1e4);
  });

  /** The Architect's ground with a Gatehouse on a cell of the front, and the cell past it, nearer the shell's heart, about to fall. */
  const about = (form: Form, kind: WorkKind = 'gatehouse'): { t: GameState; from: string; to: string } => {
    const plan = strikePlanOf(asIs(trained(ground(), { soldiers: 40 })));
    const heart = heartOf(shellOf(s));
    const nearer = (a: string, b: string) => distance(shellOf(s), a, heart) < distance(shellOf(s), b, heart);
    const c = plan.front.find((x) => x.strike > 0 && x.edges.some((e) => e.from !== HEART && nearer(x.key, e.from)))!;
    const from = c.edges.find((e) => e.from !== HEART && nearer(c.key, e.from))!.from;
    const set = off(asIs(trained({ ...ground(), groundworks: { [from]: { kind, work: 0, stands: true } } }, { soldiers: 40 })), 'movingDay', form);
    return { from, to: c.key, t: { ...set, map: { ...set.map, cells: { ...set.map.cells, [c.key]: { ...set.map.cells[c.key]!, hold: D(1e-6) } } } } };
  };

  it.each([['plain', 25], ['first', 50], ['second', 25]] as const)('Moving day, %s: a Work goes up onto the cell taken beside it for %d minutes', (form, minutes) => {
    const { t, from, to } = about(form);
    expect(lasts(t, 'movingDay')).toBe(minutes);
    const next = advance({ ...t, session: { ...t.session, mode: 'focus' } }, 1, 'focus');
    expect(next.map.cells[to]!.side).toBe('hive');
    const left = form === 'second' ? { [from]: { kind: 'gatehouse', work: 0, stands: true, free: true } } : {};
    expect(next.groundworks).toEqual({ [to]: { kind: 'gatehouse', work: 0, stands: true }, ...left });
    // The one left behind takes no place in the Lodge.
    expect(worksOf(next).has).toBe(1);
  });

  it('Moving day: a Granary stays, one being built stays, and none moves without it', () => {
    const granary = about('plain', 'granary');
    const play = (x: GameState) => advance({ ...x, session: { ...x.session, mode: 'focus' } }, 1, 'focus').groundworks;
    expect(Object.keys(play(granary.t))).toEqual([granary.from]);
    const { t, from } = about('plain');
    expect(Object.keys(play({ ...t, groundworks: { [from]: { kind: 'gatehouse', work: 1, stands: false } } }))).toEqual([from]);
    expect(Object.keys(play({ ...t, hero: { ...t.hero!, uses: {} } }))).toEqual([from]);
  });

  it('Moving day: a Keystone goes with its Work', () => {
    const { t, from, to } = about('plain');
    const both = { ...t, hero: { ...t.hero!, slots: [...t.hero!.slots.filter((x) => x.ability === 'movingDay'), { ability: 'keystone' as const, form: 'plain' as const }], uses: { ...t.hero!.uses, keystone: { cells: [from], left: 600, wait: 0 } } } };
    expect(advance({ ...both, session: { ...both.session, mode: 'focus' } }, 1, 'focus').hero!.uses.keystone!.cells).toEqual([to]);
  });

  it.each([['plain', 2, 1], ['first', 2, 2], ['second', 3, 1]] as const)('Keystone, %s: what a Work adds is × %d for 50 minutes, on %d', (form, by, works) => {
    const crowded = { ...ground(400), groundworks: { '1,0': { kind: 'granary' as const, work: 0, stands: true }, '0,1': { kind: 'granary' as const, work: 0, stands: true } } };
    const t = off(crowded, 'keystone', form, ...['1,0', '0,1'].slice(0, works));
    const at = (key: string) => harvestOrderOf(t).find((c) => c.key === key)!;
    expect(reads(t, 'keystone').cells).toHaveLength(works);
    expect(lasts(t, 'keystone')).toBe(50);
    expect(honeyRate(t).gt(honeyRate(crowded))).toBe(true);
    expect(at('1,0').places).toBe(TUNING.places.workers + TUNING.works.granary * by);
    expect(at('0,1').places).toBe(TUNING.places.workers + TUNING.works.granary * (works === 2 ? by : 1));
    // One crowding a Granary does half; under a Keystone the half is more by as much again, and never past a bee in its place.
    expect(at('1,0').does).toBeCloseTo(form === 'second' ? 1 : 0.75, 9);
  });
});

describe('the Matriarch', () => {
  const s = asIs(trained(raised(ground(400), { armoury: 3, chandlery: 3 }), { soldiers: 8, chandlers: 1 }));
  it.each([['plain', 10, 1], ['first', 20, 1], ['second', 10, 4]] as const)('High summer, %s: bees hatch four times as fast for %d minutes, and train × %d', (form, minutes, train) => {
    const t = off(s, 'highSummer', form);
    expect(hatchingNow(t) / hatchingNow(s)).toBeCloseTo(4, 9);
    expect(workingNow(s).armoury.every / workingNow(t).armoury.every).toBeCloseTo(train, 9);
    expect(lasts(t, 'highSummer')).toBe(minutes);
    const played = after(t, 1);
    expect((played.hive.brood - t.hive.brood) / (after(s, 1).hive.brood - s.hive.brood)).toBeCloseTo(4, 6);
  });

  it.each([['plain', 10], ['first', 20]] as const)('Call to arms, %s: workers crowding the honey strike at the front for %d minutes', (form, minutes) => {
    const [was, t] = [led(s, 'callToArms'), off(s, 'callToArms', form)];
    expect(bees(t)).toEqual(bees(was));
    expect(sum(strikes(t))).toBeGreaterThan(sum(strikes(was)));
    expect(honeyRate(t).lt(honeyRate(was))).toBe(true);
    // Every bee is posted once.
    const all = Object.values(posts(t)).reduce((n, p) => n + p.workers + p.soldiers + p.chandlers + p.builders + p.nurses + p.melissae, 0);
    expect(all).toBe(bees(t).total);
    expect(lasts(t, 'callToArms')).toBe(minutes);
    expect(after(t, 5).hive.cellsTaken).toBeGreaterThanOrEqual(after(was, 5).hive.cellsTaken);
  });

  it('Call to arms, second: they lay wax', () => {
    const [was, t] = [led(s, 'callToArms'), off(s, 'callToArms', 'second')];
    const laying = (g: GameState) => layingNow(g).reduce((n, l) => n + l.chandlers, 0);
    expect(laying(t)).toBeGreaterThan(laying(was));
    expect(strikes(t)).toEqual(strikes(was));
    expect(lasts(t, 'callToArms')).toBe(10);
  });

  it.each([['plain', 15], ['first', 25], ['second', 15]] as const)('Stillness, %s: no surge comes for %d minutes', (form, minutes) => {
    const due = (g: GameState): GameState => ({ ...g, husks: { ...g.husks, next: 30 } });
    const t = due(off(s, 'stillness', form));
    expect(unrestReadout(t)!.due).toBeCloseTo(minutes * MIN + 30, 6);
    expect(after(t, minutes).hive.tally.surges).toBe(0);
    expect(after(t, minutes + 1).hive.tally.surges).toBeGreaterThan(0);
    const cell = strikePlanOf(s).front[0]!.key;
    expect(shellRecoveryOn(t, cell) === 0).toBe(form === 'second');
  });
});
