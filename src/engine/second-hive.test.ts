/** Two hives, one playing and one at rest (spec 09, The second hive; ADR 0040; #602), through the actions the player has. */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, fallen, HERO_ABILITIES, leadsNext, permits, planningSecond, playing, returnReport, secondTo, sessionReplay, slotPrice, swarmsTo, takesOverNext, tookOver, type Action, type GameState, type HeroId, type ShellId } from './engine';
import { acted, hiddenAt } from './cadence.test-helper';
import { fallAndSwarm } from './climb.test-helper';
import { lastCell, lastHeart, withSecond } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;

/** The tending after Lilith's fall, on Gamaliel, with royal jelly for the slot and every Hero won. */
const tended = (jelly = 60): GameState => {
  const s = fallAndSwarm(lastCell());
  const trees = Object.fromEntries(Object.entries(s.heroes.trees).map(([id, tree]) => [id, { ...tree, abilities: HERO_ABILITIES[id as HeroId] }])) as unknown as GameState['heroes']['trees'];
  return { ...s, jelly: D(jelly), heroes: { ...s.heroes, picked: ['warrior', 'architect', 'matriarch'], trees } };
};
/** `s` after each intent in turn, all at its clock. */
const then = (s: GameState, ...intents: object[]): GameState => acted(s, ...intents.map((i) => ({ ...i, at: s.clock! }) as Action));
const planned = (hero: HeroId) => ({ type: 'planHero', hero, slots: [{ ability: HERO_ABILITIES[hero][0]!, form: 'plain' }] });
const SLOTS = { warrior: [{ ability: HERO_ABILITIES.warrior[0]!, form: 'plain' as const }], architect: [{ ability: HERO_ABILITIES.architect[0]!, form: 'plain' as const }] };
/** Two hives: Gamaliel's, played a minute, at rest, and one on `shell` begun beside it. */
const two = (shell: ShellId = 'lilith'): GameState => {
  const s = tended();
  return then({ ...s, hive: { ...s.hive, played: 60 } }, { type: 'buySlot' }, { type: 'mark', shell }, { type: 'beginSecond' });
};
const focused = (s: GameState, minutes: number): GameState => advance(then(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null }), minutes * 60, 'focus');
/** What rests, whole. */
const resting = (s: GameState) => s.second!.hive!;

describe('the slot', () => {
  it('is bought once, in tending, for its price in royal jelly, once a shell has fallen', () => {
    expect(slotPrice()).toBe(45);
    expect(permits({ ...lastCell(), clock: 0, jelly: D(60) }, { type: 'buySlot' })).not.toBe(true);
    expect(permits(tended(44), { type: 'buySlot' })).not.toBe(true);
    const bought = then(tended(), { type: 'buySlot' });
    expect(bought.jelly).toEqual(D(15));
    expect(bought.second).toEqual({ hive: null, swapsAt: 'fall', slot: 0 });
    expect(permits({ ...bought, jelly: D(100) }, { type: 'buySlot' })).not.toBe(true);
    expect(permits(then(tended(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null }), { type: 'buySlot' })).not.toBe(true);
  });

  it('changes nothing of the hive that plays while it is empty', () => {
    const [plain, bought] = [tended(), then(tended(), { type: 'buySlot' })];
    const [a, b] = [focused(bought, 10), focused(plain, 10)];
    expect([a.map, a.hive, a.honey, a.wax, a.husks]).toEqual([b.map, b.hive, b.honey, b.wax, b.husks]);
  });
});

describe('planning a second hive', () => {
  it('reads as begun hives do: the first’s shell and Hero taken, on the shell it would begin on', () => {
    const s = then({ ...tended(), hero: { id: 'warrior', slots: SLOTS.warrior, uses: {} } }, { type: 'buySlot' });
    const plan = planningSecond(s);
    expect([swarmsTo(plan), leadsNext(plan)]).toEqual([secondTo(s), null]);
    expect(permits(plan, { type: 'mark', shell: 'gamaliel' })).not.toBe(true);
    expect(permits(plan, { type: 'planHero', hero: 'warrior', slots: SLOTS.warrior })).not.toBe(true);
    const chosen = then(s, { type: 'planHero', hero: 'architect', slots: SLOTS.architect });
    expect(leadsNext(planningSecond(chosen))?.id).toBe('architect');
    const begun = then(chosen, { type: 'beginSecond' });
    expect([begun.ladder.shell, begun.hero?.id]).toEqual([swarmsTo(planningSecond(chosen)), 'architect']);
  });

  it('is the state itself with no empty slot', () => {
    for (const s of [tended(), two()]) expect(planningSecond(s)).toBe(s);
  });
});

describe('beginning a second hive', () => {
  it('begins on the shell marked, playing, the first at rest just as it stood with its own plan begun afresh', () => {
    const s = then(tended(), { type: 'buySlot' }, { type: 'mark', shell: 'lilith' });
    const begun = then(s, { type: 'beginSecond' });
    expect([begun.ladder.shell, resting(begun).shell]).toEqual(['lilith', 'gamaliel']);
    expect(begun.hive.played).toBe(0);
    expect(resting(begun)).toMatchObject({ map: s.map, hive: s.hive, honey: s.honey, buildings: s.buildings, mark: 'highest', nextVow: false, next: null });
    expect(begun.map.seed).not.toBe(s.map.seed);
    // Royal jelly, Queen powers, renown and the ladder's record are the player's.
    expect([begun.jelly, begun.queen, begun.ladder.defeats, begun.heroes.trees]).toEqual([s.jelly, s.queen, s.ladder.defeats, s.heroes.trees]);
  });

  it('goes to the highest open shell but the first’s with none marked, and is led by the Hero planned, never the first’s', () => {
    const led = then(tended(), { type: 'lead', hero: 'warrior', slots: SLOTS.warrior }, { type: 'buySlot' });
    expect(led.hero?.id).toBe('warrior');
    const alone = then(led, { type: 'beginSecond' });
    expect(alone.ladder.shell).toBe('lilith');
    expect(alone.hero).toBeNull();
    expect(permits(alone, { type: 'lead', hero: 'warrior', slots: SLOTS.warrior })).not.toBe(true);
    expect(permits(alone, { type: 'lead', hero: 'architect', slots: SLOTS.architect })).toBe(true);
    const played = then({ ...led, hive: { ...led.hive, played: 60 } }, planned('architect'), { type: 'beginSecond' });
    expect([played.hero?.id, resting(played).hero?.id]).toEqual(['architect', 'warrior']);
    expect(leadsNext(played)?.id).not.toBe('warrior');
  });
});

describe('the two hives', () => {
  it('change places freely in tending, and back to just what they were', () => {
    const s = two();
    const other = then(s, { type: 'swap' });
    expect([other.ladder.shell, resting(other).shell]).toEqual(['gamaliel', 'lilith']);
    expect(then(other, { type: 'swap' })).toEqual(s);
    // Each keeps its slot (#611): it is the one that plays that changes.
    expect([s.second!.slot, other.second!.slot]).toEqual([1, 0]);
    expect(permits(focused(s, 1), { type: 'swap' })).not.toBe(true);
  });

  it('leave the one at rest as it was, whatever the other plays', () => {
    const s = two();
    const after = focused(s, 45);
    expect(after.hive.played).toBeGreaterThan(s.hive.played);
    expect(resting(after)).toEqual(resting(s));
  });

  it('are never on one shell: neither marks the other’s, and a swarm passes it by', () => {
    const s = two();
    expect(permits(s, { type: 'mark', shell: 'gamaliel' })).not.toBe(true);
    // Lilith's hive plays; the highest open but Gamaliel, where the other is.
    expect(swarmsTo(s)).toBe('lilith');
    const on = then(s, { type: 'swarm' });
    expect(on.ladder.shell).not.toBe('gamaliel');
    expect(resting(on)).toEqual(resting(s));
  });

  it('keep a plan each: a shell marked and a Hero planned for one are not the other’s', () => {
    const s = then(two(), { type: 'mark', shell: 'propylaia' }, planned('matriarch'));
    const other = then(s, { type: 'swap' });
    expect([other.mark, other.heroes.next]).toEqual(['highest', null]);
    expect(then(other, { type: 'swap' }).heroes.next?.id).toBe('matriarch');
  });
});

/** `s` in a focus session `seconds` in. */
const inSession = (s: GameState, seconds: number): GameState => advanceTo(acted(advanceTo(s, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), seconds * 1000);
const last = (s: GameState): GameState => ({ ...s, second: { ...s.second!, swapsAt: 'last' } });

describe('the other hive taking over in a session', () => {
  it('comes the moment the heart falls, the first waiting on its fallen shell with its last cells left', () => {
    const s = inSession(withSecond(lastHeart(), 'gamaliel'), 600);
    expect([s.ladder.shell, resting(s).shell]).toEqual(['gamaliel', 'lilith']);
    expect(s.hive.played).toBe(599);
    expect(s.session.half).toMatchObject({ shell: 'lilith' });
    const first = playing(s, resting(s));
    expect(fallen(first)).toBe(true);
    expect(Object.values(first.map.cells).some((c) => c.side === 'shell')).toBe(true);
    // The session is one: all of it is credited, and the jelly paid once.
    expect([s.credited, s.jelly.toNumber()]).toEqual([600, 30]);
  });

  it('waits for the last cell where the player has it so, or never comes while one is left', () => {
    expect(inSession(last(withSecond(lastHeart(), 'gamaliel')), 600).ladder.shell).toBe('lilith');
    const done = inSession(last(withSecond(lastCell(), 'gamaliel')), 600);
    expect(done.ladder.shell).toBe('gamaliel');
    expect(done.ladder.completions.map((c) => c.shell)).toEqual(['lilith']);
    expect(done.jelly.toNumber()).toBe(45);
  });

  it('happens once a session, and not for a hive with nothing left to do', () => {
    // Both a heart from done: the second falls too, and stays.
    const both = inSession(withSecond(lastCell(), 'gamaliel', lastCell('gamaliel')), 600);
    expect(both.ladder.defeats.map((d) => d.shell)).toEqual(['lilith', 'gamaliel']);
    expect(both.ladder.shell).toBe('gamaliel');
    const spent = advance(lastCell('gamaliel'), 1, 'breather');
    expect(inSession(withSecond(lastCell(), 'gamaliel', spent), 600).ladder.shell).toBe('lilith');
  });

  it('is named beforehand by where it goes, and not once it has come', () => {
    const s = withSecond(lastHeart(), 'gamaliel');
    expect(takesOverNext(s)).toBe('gamaliel');
    expect(takesOverNext(inSession(s, 60))).toBeNull();
    expect(takesOverNext(lastHeart())).toBeNull();
  });

  it('plays the same in one stretch as second by second', () => {
    const start = withSecond(lastHeart(), 'gamaliel');
    let steps = inSession(start, 0);
    for (let t = 1; t <= 120; t++) steps = advanceTo(steps, t * 1000);
    expect(steps).toEqual(inSession(start, 120));
  });

  it('is told by one report, each hive’s half under its own shell, and played back in two stretches', () => {
    const s = acted(inSession(withSecond(lastHeart(), 'gamaliel'), 600), { type: 'endFocus', at: 600_000 });
    const lines = returnReport(s);
    expect(lines[0]).toMatchObject({ kind: 'falls', name: 'Galleria banished' });
    expect(lines.find((l) => l.kind === 'arrived')).toMatchObject({ name: 'Braula', value: 'took over 10 min ago' });
    expect(sessionReplay(s)!.stretches.map((x) => x.shell)).toEqual(['lilith', 'gamaliel']);
  });

  it('comes in away time answered for too, once it is counted', () => {
    const begun = acted(advanceTo(withSecond(lastHeart(), 'gamaliel'), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
    const away = acted(advanceTo(hiddenAt(begun, 0), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });
    if (away.honesty === null) throw new Error('nothing to answer for');
    const s = apply(away, { type: 'answerHonesty', working: true, at: 40 * MIN });
    expect(s.ladder.shell).toBe('gamaliel');
    expect(s.report!.half).toMatchObject({ shell: 'lilith' });
    expect(s.credited).toBe(40 * 60);
  });
});

describe('a Hero’s cooldowns', () => {
  it('run down by the focus its own hive played', () => {
    const slots = [{ ability: 'highSummer' as const, form: 'plain' as const }];
    const uses = { highSummer: { cells: [], left: 0, wait: 3000 } };
    const start = lastHeart();
    const s = withSecond({ ...start, hero: { id: 'matriarch' as const, slots, uses } }, 'gamaliel');
    const after = inSession(s, 600);
    expect(resting(after).hero!.uses.highSummer!.wait).toBe(2999);
  });
});

describe('that the other hive took over', () => {
  it('says which played first, what it left and how long ago, in the run it was in alone', () => {
    const s = then(withSecond(lastHeart(), 'gamaliel'));
    const run = focused({ ...s, clock: 0 }, 3);
    const over = tookOver(run)!;
    expect(run.ladder.shell).toBe('gamaliel');
    expect(over.was.ladder.shell).toBe('lilith');
    expect(over.left).toBe(Object.values(run.second!.hive!.map.cells).filter((c) => c.side === 'shell').length);
    expect(over.ago).toBe(run.hive.played);
    expect(tookOver(s)).toBeNull();
    expect(tookOver(focused(tended(), 1))).toBeNull();
  });
});
