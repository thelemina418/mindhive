/** Each Hero's fourth and fifth Hero abilities (spec 09, Heroes; #567), in each of their forms, as they play and as they are read. */
import { describe, expect, it } from 'vitest';
import { advance, bees, demonAt, demonReading, demonsOf, frontWalls, harvestOrderOf, heartOf, honeyRate, layingNow, levelIn, malphasHolds, neighbours, permits, shellOf, shellRecoveryOn, slotReadouts, strikePlanOf, turnsAny, unrestReadout, waxNow, workOn, worksOf, HERO_ABILITIES, TUNING, type Form, type GameState, type HeroAbilityId, type HeroId, type HeroSlot } from './engine';
import { acted } from './cadence.test-helper';
import { allWon } from './heroes.test-helper';
import { alsoHeld, crafted, raised, trained } from './ground.test-helper';
import { D } from './num';
import { through } from './classes';
import { coveredBy } from './heroes';
import { actingNow } from './hero-rules';
import { wallsHeld } from './demon-rules';
import type { ShellId } from './shells';

const MIN = 60;
const focusing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'focus' } });
const opened = (s: GameState): GameState => ({ ...allWon(s), ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 0 }] } });
const asIs = (s: GameState): GameState => ({ ...s, orders: { ...s.orders, wants: { ...s.hive.trained } } });
const HERO_OF = Object.fromEntries((Object.entries(HERO_ABILITIES) as [HeroId, readonly HeroAbilityId[]][]).flatMap(([h, all]) => all.map((a) => [a, h]))) as Record<HeroAbilityId, HeroId>;
const slotsOf = (ability: HeroAbilityId, form: Form): HeroSlot[] => [{ ability, form }, { ability: HERO_ABILITIES[HERO_OF[ability]].find((a) => a !== ability)!, form: 'plain' }];
const led = (s: GameState, ability: HeroAbilityId, form: Form = 'plain'): GameState => acted(s, { type: 'lead', hero: HERO_OF[ability], slots: slotsOf(ability, form), at: 0 });
const off = (s: GameState, ability: HeroAbilityId, form: Form = 'plain', cell: string | null = null): GameState => acted(led(s, ability, form), { type: 'setOff', ability, cell, at: 0 });
const reads = (s: GameState, ability: HeroAbilityId) => slotReadouts(s).find((r) => r.ability === ability)!;
const covered = (s: GameState, ability: HeroAbilityId) => coveredBy(s, reads(s, ability)).sort();
const played = (s: GameState, seconds: number): GameState => advance(focusing(s), seconds, 'focus');
/** `s` with the shell's cell `key` at `hold`. */
const worn = (s: GameState, key: string, hold: number): GameState => ({ ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, hold: D(hold) } } } });
const on = (shell: ShellId, brood = 200): GameState => opened(crafted({}, brood, shell));
const lilith = (brood = 200): GameState => opened(alsoHeld(crafted({}, brood), '2,0', '1,1', '2,-1'));
const refused = { refused: true };

describe('Breach', () => {
  const start = asIs(trained(on('gamaliel'), { soldiers: 40, melissae: 8 }));
  const shell = shellOf(start);
  const heart = heartOf(shell);
  const shells = (g: GameState, key: string) => neighbours(shell, key).filter((k) => g.map.cells[k]?.side === 'shell' && k !== heart);
  // The hive's ground brought up beside a cell that turns something away, next to another that does.
  const rated = Object.keys(start.map.cells).find((k) => start.map.cells[k]!.side === 'shell' && k !== heart && turnsAny(shell, k) && shells(start, k).some((n) => !turnsAny(shell, n)) && shells(start, k).some((n) => turnsAny(shell, n)))!;
  const s = alsoHeld(start, shells(start, rated).find((n) => !turnsAny(shell, n))!);
  const front = strikePlanOf(s).front.map((c) => c.key);
  const full = (g: GameState, key: string) => strikePlanOf(g).front.find((c) => c.key === key)!.full;

  it('is aimed where something is turned away, and nowhere before magic is met', () => {
    const plain = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell' && !turnsAny(shell, k))!;
    const at = (cell: string, of = s) => permits(led(of, 'breach'), { type: 'setOff', ability: 'breach', cell });
    expect([at(rated), at(plain), at('1,0')]).toEqual([true, refused, refused]);
    expect(at('3,0', lilith())).toEqual(refused);
  });

  it('lets all strike and magic through on its cell for 25 minutes, and on no other', () => {
    const t = off(s, 'breach', 'plain', rated);
    expect(full(t, rated)).toBeGreaterThan(full(s, rated));
    for (const other of front.filter((k) => k !== rated)) expect(full(t, other)).toBeCloseTo(full(s, other), 9);
    expect(reads(t, 'breach').acts).toBe(25 * MIN);
    expect(reads(t, 'breach').wait).toBe(50 * MIN);
  });

  it('first: the cells beside it turn a fifth less, and still do once it falls', () => {
    const t = off(s, 'breach', 'first', rated);
    const beside = neighbours(shell, rated).filter((k) => s.map.cells[k]?.side === 'shell');
    expect(covered(t, 'breach')).toEqual([rated, ...beside].sort());
    const open = full(off(s, 'breach', 'plain', rated), rated);
    expect(full(t, rated)).toBeCloseTo(open, 9);
    // The one of them that turns something away, as it is and with a fifth of that gone.
    const next = beside.find((k) => turnsAny(shell, k))!;
    const arms = (g: GameState, arm: 'strike' | 'magic') => through(shell, next, arm, actingNow(g).breached.get(next));
    for (const arm of ['strike', 'magic'] as const) expect(1 - arms(t, arm)).toBeCloseTo(0.8 * (1 - arms(s, arm)), 9);
    const fell = played(worn(t, rated, 0), 1);
    expect(fell.map.cells[rated]!.side).toBe('hive');
    expect(covered(fell, 'breach')).toEqual(beside.sort());
  });

  it('is over once its cell falls, or second: moves on to one that turns something away', () => {
    expect(reads(played(worn(off(s, 'breach', 'plain', rated), rated, 0), 1), 'breach')).toMatchObject({ acts: 0, cells: [] });
    const next = reads(played(worn(off(s, 'breach', 'second', rated), rated, 0), 1), 'breach').cells[0]!;
    expect(neighbours(shell, rated)).toContain(next);
    expect(turnsAny(shell, next)).toBe(true);
    // It turns a fifth less there, where its first cell turned nothing.
    expect(actingNow(off(s, 'breach', 'second', rated)).breached).toEqual(new Map([[rated, 1]]));
    expect(actingNow(played(worn(off(s, 'breach', 'second', rated), rated, 0), 1)).breached).toEqual(new Map([[next, TUNING.heroes.breach]]));
  });
});

describe('Riposte', () => {
  const s = asIs(trained(lilith(), { soldiers: 40 }));
  /** `g` with a husk a second off `2,0`, `wax` on it, and no surge coming. */
  const struck = (g: GameState, wax: number): GameState => ({ ...g, wax: { '2,0': wax }, husks: { ...g.husks, next: 1e6, flying: [{ target: '2,0', left: 1 }] } });
  const holds = (g: GameState) => (key: string) => g.map.cells[key]!.hold.toNumber();

  it.each([['plain', 15], ['first', 25], ['second', 15]] as const)('%s: for %d minutes a husk that dies on wax costs the front a minute of strike', (form, minutes) => {
    const [was, t] = [led(s, 'riposte', form), off(s, 'riposte', form)];
    expect(reads(t, 'riposte').acts).toBe(minutes * MIN);
    const [a, b] = [played(struck(was, 1e4), 1), played(struck(t, 1e4), 1)];
    const hit = strikePlanOf(t).front.filter((c) => c.strike > 0);
    expect(hit.length).toBeGreaterThan(0);
    for (const { key, strike } of hit) expect(holds(a)(key) - holds(b)(key)).toBeCloseTo(Math.min(holds(a)(key), 60 * strike), 6);
  });

  it('does nothing for a husk that takes its cell', () => {
    const [a, b] = [played(struck(led(s, 'riposte'), 0), 1), played(struck(off(s, 'riposte'), 0), 1)];
    expect(b.map.cells['2,0']!.side).toBe('shell');
    expect(b.map.cells).toEqual(a.map.cells);
  });

  it('second: cuts a minute off every cooldown too', () => {
    const [a, b] = [played(struck(off(s, 'riposte'), 1e4), 1), played(struck(off(s, 'riposte', 'second'), 1e4), 1)];
    expect(reads(a, 'riposte').wait - reads(b, 'riposte').wait).toBeCloseTo(MIN, 6);
  });

  it('takes a cell it wears open in the next second, the same in one stretch as in two', () => {
    const key = strikePlanOf(s).front.find((c) => c.strike > 0)!.key;
    const t = worn(struck(off(s, 'riposte'), 1e4), key, 30 * strikePlanOf(s).front.find((c) => c.key === key)!.strike);
    const one = played(t, 1);
    expect(one.map.cells[key]!.hold.toNumber()).toBe(0);
    expect(played(one, 1).map.cells[key]!.side).toBe('hive');
    expect(played(one, 1).hive).toEqual(played(t, 2).hive);
  });
});

describe('Footings', () => {
  const base = asIs(trained(raised(lilith(), { lodge: 3 }), { soldiers: 8 }));
  const s = { ...base, levels: { '2,0': { level: 6, work: 10 }, '1,1': { level: 2, work: 0 } } };
  const key = neighbours(shellOf(s), '2,0').find((k) => s.map.cells[k]?.side === 'shell')!;
  const takes = (g: GameState, at = key): GameState => played(worn(g, at, 0), 1);

  it('a cell taken starts at the level of the best beside it, or its own where that is higher', () => {
    expect(levelIn(takes(led(s, 'footings')).levels, key)).toBe(0);
    const t = off(s, 'footings');
    expect(reads(t, 'footings').acts).toBe(25 * MIN);
    expect(takes(t).levels[key]).toEqual({ level: 6, work: 0 });
    expect(takes({ ...t, levels: { ...t.levels, [key]: { level: 9, work: 3 } } }).levels[key]).toEqual({ level: 9, work: 3 });
  });

  it('first: with two walls', () => {
    const walls = (g: GameState) => frontWalls(takes(g)).find((w) => w.key === key)!.full;
    expect([walls(off(s, 'footings')), walls(off(s, 'footings', 'first'))]).toEqual([1, 2]);
  });

  it('second: with a Work the Lodge doesn’t count, as is another ordered in its place', () => {
    const t = { ...takes(off(s, 'footings', 'second')), session: s.session };
    expect(workOn(t, key)).toEqual({ kind: s.map.cells[key]!.yield > 1 ? 'granary' : 'gatehouse', work: 0, stands: true, free: true });
    expect(worksOf(t)).toEqual({ has: 0, may: 3 });
    const other = acted(t, { type: 'orderWork', cell: key, kind: 'trench', at: 0 }, { type: 'orderWork', cell: '1,0', kind: 'onager', at: 0 });
    expect(workOn(other, key)).toMatchObject({ kind: 'trench', stands: false, free: true });
    expect(worksOf(other)).toEqual({ has: 1, may: 3 });
    const deposit = { ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, yield: 4 as const } } } };
    expect(workOn(takes(off(deposit, 'footings', 'second')), key)!.kind).toBe('granary');
  });
});

describe('Buttress', () => {
  const s = { ...asIs(trained(raised(lilith(), { chandlery: 3 }), { chandlers: 6 })), honey: D(1e6) };
  const laid = (g: GameState) => played(g, 1).hive.tally;

  it.each(['plain', 'first', 'second'] as const)('%s: wax goes on twice as fast for 25 minutes, as read and as played', (form) => {
    const [was, t] = [led(s, 'buttress', form), off(s, 'buttress', form)];
    expect(reads(t, 'buttress').acts).toBe(25 * MIN);
    expect(waxNow(t).laid / waxNow(was).laid).toBeCloseTo(2, 9);
    expect(laid(t).waxLaid).toBeCloseTo(waxNow(t).laid, 9);
    expect(laid(t).waxHoney.toNumber()).toBeCloseTo(waxNow(t).cost, 9);
    expect(waxNow(t).cost === 0).toBe(form === 'first');
    expect(unrestReadout(t)!.price === 0).toBe(form === 'first');
    expect(frontWalls(t)[0]!.holds - frontWalls(was)[0]!.holds).toBe(form === 'second' ? 1 : 0);
  });

  it('first: lays with no honey to pay for it', () => {
    const poor = { ...s, honey: D(0), hive: { ...s.hive, brood: 6 } };
    expect(laid(off(poor, 'buttress', 'first')).waxLaid).toBeGreaterThan(0);
  });

  it('second: the chandlers fill the wall it adds', () => {
    const t = { ...off(s, 'buttress', 'second'), wax: Object.fromEntries(frontWalls(s).map((w) => [w.key, wallsHeld(new Set(), w.key) * unrestReadout(s)!.takes])) };
    expect(layingNow({ ...t, hero: null })).toEqual([]);
    expect(layingNow(t).length).toBeGreaterThan(0);
    expect(laid(t).waxLaid).toBeGreaterThan(0);
  });
});

describe('Honeyflow', () => {
  const s = asIs(lilith(400));
  it.each([['plain', 10, 1], ['first', 20, 1], ['second', 10, 2]] as const)('%s: workers crowding work in full for %d minutes, and a deposit gives × %d', (form, minutes, deposits) => {
    const [was, t] = [led(s, 'honeyflow', form), off(s, 'honeyflow', form)];
    expect(reads(t, 'honeyflow').acts).toBe(minutes * MIN);
    expect(harvestOrderOf(t).every((c) => c.does === 1)).toBe(true);
    const worth = (g: GameState) => Object.fromEntries(harvestOrderOf(g).map((c) => [c.key, c.worth]));
    for (const [key, w] of Object.entries(worth(was))) expect(worth(t)[key]).toBeCloseTo(w * (s.map.cells[key]!.yield > 1 ? deposits : 1), 9);
    expect(honeyRate(t).gt(honeyRate(was))).toBe(true);
    expect(played(t, 1).hive.tally.made.toNumber()).toBeCloseTo(honeyRate(t).toNumber(), 6);
    expect(bees(t)).toEqual(bees(was));
  });
});

describe('Lullaby', () => {
  /** The first shell with a demon of `kind`, all its ground the shell's but the start. */
  const withDemon = (kind: string): { s: GameState; key: string } => {
    for (const id of ['gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel', 'thaumiel'] as const) {
      const s = asIs(trained(on(id), { soldiers: 40, melissae: 8 }));
      const key = Object.entries(demonsOf(shellOf(s))).find(([, k]) => k === kind)?.[0];
      if (key !== undefined) return { s, key };
    }
    throw new Error(`No shell has a ${kind}.`);
  };

  it('is aimed at a demon, and nowhere with none', () => {
    const { s, key } = withDemon('buer');
    const at = (cell: string) => permits(led(s, 'lullaby'), { type: 'setOff', ability: 'lullaby', cell });
    expect([at(key), at(heartOf(shellOf(s)))]).toEqual([true, refused]);
  });

  it('puts one demon to sleep for 25 minutes, and it wakes after', () => {
    const { s, key } = withDemon('buer');
    const beside = neighbours(shellOf(s), key).find((k) => s.map.cells[k]?.side === 'shell' && !neighbours(shellOf(s), k).some((n) => n !== key && demonAt(shellOf(s), s.map.cells, n) === 'buer'))!;
    const t = off(s, 'lullaby', 'plain', key);
    expect(demonReading(t, key)).toMatchObject({ sleeps: true, awake: false });
    expect(shellRecoveryOn(s, beside) / shellRecoveryOn(t, beside)).toBeCloseTo(TUNING.demons.buer, 9);
    expect(covered(t, 'lullaby')).toEqual([key]);
    // Nothing struck, so it stands throughout.
    const idle = { ...t, hive: { ...t.hive, trained: { ...t.hive.trained, soldiers: 0, melissae: 0 } }, orders: { ...t.orders, wants: { ...t.orders.wants, soldiers: 0, melissae: 0 } } };
    expect(demonReading(played(idle, 25 * MIN - 1), key)!.awake).toBe(false);
    const woke = played(idle, 25 * MIN);
    expect(demonReading(woke, key)!.awake).toBe(true);
    expect(Object.values(woke.map.cells).some((c) => 'asleep' in c)).toBe(false);
  });

  it('first: every demon of its kind, and none of another', () => {
    const { s, key } = withDemon('buer');
    const demons = demonsOf(shellOf(s));
    const t = off(s, 'lullaby', 'first', key);
    expect(covered(t, 'lullaby')).toEqual(Object.keys(demons).filter((k) => demons[k] === 'buer').sort());
    for (const k of Object.keys(demons).filter((d) => demons[d] !== 'buer')) expect(t.map.cells[k]).not.toHaveProperty('asleep');
  });

  it('second: its cell recovers nothing', () => {
    const { s, key } = withDemon('buer');
    expect(shellRecoveryOn(off(s, 'lullaby', 'plain', key), key)).toBeGreaterThan(0);
    expect(shellRecoveryOn(off(s, 'lullaby', 'second', key), key)).toBe(0);
  });

  it('a Bael asleep lets every soldier in, and a Malphas is worn as if it held no harder', () => {
    for (const kind of ['bael', 'malphas'] as const) {
      const { s, key } = withDemon(kind);
      const shell = shellOf(s);
      // The hive's ground brought up beside it.
      const near = alsoHeld(s, neighbours(shell, key).find((k) => s.map.cells[k]?.side === 'shell' && k !== heartOf(shell))!);
      const at = (g: GameState) => strikePlanOf(g).front.find((c) => c.key === key)!;
      const t = off(near, 'lullaby', 'plain', key);
      if (kind === 'malphas') expect(at(t).full / at(near).full).toBeCloseTo(malphasHolds(shell), 9);
      else expect(at(t).edges[0]!.places / at(near).edges[0]!.places).toBe(TUNING.places.soldiers / TUNING.demons.bael);
    }
  });

  it('is off the map with another Hero chosen before the hive has played', () => {
    const { s, key } = withDemon('buer');
    const t = led(off(s, 'lullaby', 'plain', key), 'warCry');
    expect(t.map.cells[key]).not.toHaveProperty('asleep');
  });
});
