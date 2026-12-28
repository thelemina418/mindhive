import { describe, expect, it } from 'vitest';
import { nextBounty, advanceTo, apply, fallen, goal, grimoireEntries, returnReport, initialState, layOut, permits, shellById, showsSwarm, swarmLine, swarmsNowTo, swarmsTo, DEFAULT_ORDERS, shortestBeeline, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld, held, lastCell, staysOn } from './ground.test-helper';
import { bought, saved, savedMore } from './saved.test-helper';
import { D } from './num';

const MIN = 60_000;

/** Lilith's last cell taken in a 15-minute untimed session (banking a breather), the report dismissed at 15 minutes: with auto-swarm on and Gamaliel marked (the highest open, by default) the hive is on it by then. */
const fellFrom = (s: GameState): GameState => {
  const begun = acted(advanceTo(s, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN });
};
const swarmedOn = (): GameState => fellFrom(lastCell());
/** The same fall with auto-swarm off: the hive stays on fallen Lilith. */
const fallenLilith = (): GameState => fellFrom(staysOn(lastCell()));

/**
 * Gamaliel standing, mid-attempt, after a defeat of Lilith: 80 minutes of
 * Lilith's play (its map serves; only the shell named changes nothing here
 * but what the swarm reads), honey saved, a nursery, an armoury and a lodge
 * raised, the orders changed and a beeline drawn to 9,0 over the aim heart,
 * its held cells built up. The defeat is spread over the state: no play reaches a second shell cheaply; so are 2,0 and
 * 2,-1, held by hand after it with wax past what the shell's surges take in the ten minutes more.
 */
function standing(): GameState {
  const s = { ...alsoHeld(saved(80), '2,0', '2,-1'), wax: { '2,0': 1e6, '2,-1': 1e6 } };
  const ladder = { shell: 'lilith' as const, defeats: [{ shell: 'lilith' as const, vows: {}, credited: 0 }], completions: [], reliquaries: {} };
  const at = s.clock!;
  const tended = acted(
    bought({ ...s, ladder }, ['nursery', 'armoury', 'lodge'], at),
    { type: 'setQueue', queue: ['chandlers', 'soldiers', 'chandlers'], at },
    { type: 'setWant', caste: 'soldiers', want: 3, at },
    { type: 'setAim', aim: 'heart', at },
  );
  const lined = acted(tended, { type: 'setBeeline', beeline: shortestBeeline(tended, '9,0'), at });
  return savedMore(lined, 10);
}

const swarmAt = (s: GameState): GameState => acted(s, { type: 'swarm', at: s.clock ?? 0 });

describe('the swarm by itself (spec 06, Between shells)', () => {
  it('flies to the highest open shell the moment its heart falls, its layout drawn from a seed derived from the last', () => {
    const before = lastCell();
    const s = swarmedOn();
    expect(s.ladder.shell).toBe('gamaliel');
    expect(s.ladder.defeats.map((d) => d.shell)).toEqual(['lilith']);
    expect(s.map.seed).not.toBe(before.map.seed);
    // The shell's layout, played on since the swarm for what was left of the session.
    expect(Object.keys(s.map.cells)).toEqual(Object.keys(layOut(s.map.seed, shellById('gamaliel')).cells));
    // Purely: the same fall swarms to the same seed.
    expect(swarmedOn().map.seed).toBe(s.map.seed);
    expect(fallen(s)).toBe(false);
    expect(goal(s)).toBe("Banish Gamaliel");
  });

  it('keeps a banked breather banked', () => {
    const s = swarmedOn();
    expect(s.banked).not.toBeNull();
  });

  it('is off in a new game, and off, the hive stays on the shell, its husks stopped (#577)', () => {
    expect(initialState(5).autoSwarm).toBe(false);
    const s = fallenLilith();
    expect(s.ladder.shell).toBe('lilith');
    expect(fallen(s)).toBe(true);
    expect(s.hive.tally.husksCame).toBe(0);
  });

  it('brings Swarm, Mark and Ladder into the Grimoire', () => {
    const names = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(names(lastCell())).not.toContain('Swarm');
    expect(names(swarmedOn())).toEqual(expect.arrayContaining(['Swarm', 'Mark', 'Ladder']));
  });
});

describe('swarm by hand (spec 06, Swarm)', () => {
  it('is refused before any defeat', () => {
    const s = advanceTo(initialState(5), 0);
    expect(showsSwarm(s)).toBe(false);
    expect(permits(s, { type: 'swarm' })).toEqual({ refused: true });
    expect(apply(s, { type: 'swarm', at: 0 })).toBe(s);
  });

  it('is refused in focus and in a breather', () => {
    const marking = fallenLilith();
    expect(showsSwarm(marking)).toBe(true);
    expect(permits(marking, { type: 'swarm' })).toBe(true);
    const focus = acted(marking, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 15 * MIN });
    expect(permits(focus, { type: 'swarm' })).toEqual({ waits: 'focus' });
    expect(apply(focus, { type: 'swarm', at: 15 * MIN })).toBe(focus);
    const breather = acted(marking, { type: 'takeBreather', at: 15 * MIN });
    expect(permits(breather, { type: 'swarm' })).toEqual({ waits: 'breather' });
  });

  it('names where a swarm by hand flies from a shell that stands: the highest open shell then, a fresh start on it while it is it (spec 06, Made exact by #443)', () => {
    const s = standing();
    expect(swarmsNowTo(s)).toBe('Gamaliel');
    expect(swarmsNowTo(acted(s, { type: 'mark', shell: 'lilith', at: s.clock! }))).toBe('a fresh Lilith');
    // On Gamaliel, the highest open shell: its fall would swarm on to Samael, a swarm by hand now starts it afresh, and says so.
    const on = swarmedOn();
    expect(swarmLine(on)).toBe('The moment Gamaliel is banished, mid-session too, the hive swarms to Samael.');
    expect(swarmsNowTo(on)).toBe('a fresh Gamaliel');
    expect(swarmAt(on).ladder.shell).toBe('gamaliel');
  });

  it('flies to the shell marked, Lilith again included', () => {
    const fell = fallenLilith();
    const again = swarmAt(acted(fell, { type: 'mark', shell: 'lilith', at: 15 * MIN }));
    expect(again.ladder.shell).toBe('lilith');
    expect(fallen(again)).toBe(false);
    expect(again.map.seed).not.toBe(fell.map.seed);
  });

  it('leaves a first level of each building with work there, and clears the ground held, the cells’ levels and the hive’s life, and starts the honey afresh', () => {
    const s = standing();
    expect(s.honey.gt(0)).toBe(true);
    expect(s.buildings).not.toEqual(initialState().buildings);
    expect(s.hive.trained.soldiers).toBeGreaterThan(0);
    expect(held(s).length).toBeGreaterThan(4);
    expect(s.levels).not.toEqual({});
    const b = swarmAt(s);
    expect(b.ladder.shell).toBe('gamaliel');
    // Back to what every attempt on Gamaliel starts with (#482).
    expect(b.honey).toEqual(D(780));
    // So the hive that arrives mid-session trains and works before any tending.
    expect(Object.values(b.buildings).map((x) => x.level)).toEqual([1, 1, 1, 1, 1, 1]);
    const lilith = swarmAt({ ...s, mark: 'lilith' });
    expect(lilith.buildings).toMatchObject({ armoury: { level: 1 }, chandlery: { level: 1 }, shrine: { level: 0 } });
    // The four cells every attempt begins on, and Regnum's one since Lilith has fallen (spec 06, Virtues).
    expect(b.regnum).toHaveLength(1);
    expect(held(b)).toHaveLength(4 + 1);
    expect(b.levels).toEqual({});
    expect(b.hive).toEqual(initialState(0, 'gamaliel').hive);
  });

  it('keeps jelly, defeats, planet time, habits, history, intentions, deeds, and every order but the beeline; a standing shell pays nothing', () => {
    const s = acted(standing(), { type: 'setIntention', planet: 'Moon', minutes: 30, at: 0 });
    const b = swarmAt(s);
    expect(b.jelly).toEqual(s.jelly);
    expect(b.ladder.defeats).toEqual(s.ladder.defeats);
    expect(b.credited).toBe(s.credited);
    expect(b.planetTime).toEqual(s.planetTime);
    expect(b.habits).toEqual(s.habits);
    expect(b.history).toEqual(s.history);
    expect(b.intentions).toEqual(s.intentions);
    expect(b.deeds).toEqual(s.deeds);
    // What is wanted and what is left of the training queue are kept (spec 09, The training queue), here two chandlers no building trains; the beeline is cleared, and the aim goes back to the one it was drawn over.
    expect(s.orders).toMatchObject({ aim: 'beeline', beeline: { was: 'heart' } });
    expect(b.orders).toEqual({ ...DEFAULT_ORDERS, queue: ['chandlers', 'chandlers'], wants: { nurses: 'all', builders: 'all', soldiers: 3, chandlers: 'all', melissae: 'all' }, aim: 'heart', beeline: null });
  });
});

describe('the return report of a session the hive swarmed in (spec 06, Between shells)', () => {
  it('tells both halves: the fall and what changed on the shell, then the new shell’s lines under `arrived`', () => {
    const begun = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    const ended = acted(advanceTo(begun, 30 * MIN), { type: 'endFocus', at: 30 * MIN });
    const lines = returnReport(ended);
    const kinds = lines.map((l) => l.kind);
    expect(lines[0]).toEqual({ kind: 'falls', name: 'Lilith banished', value: '1 min in', detail: null });
    expect(kinds.indexOf('bounty')).toBeLessThan(kinds.indexOf('arrived'));
    expect(lines[kinds.indexOf('arrived')]).toEqual({ kind: 'arrived', name: 'Gamaliel', value: 'arrived 30 min ago', detail: null });
    // Each half has its own honey line; ground was taken before the shell's fall alone, since no armoury stands on the new shell.
    expect(kinds.filter((k) => k === 'honey')).toHaveLength(2);
    expect(kinds.indexOf('ground')).toBeLessThan(kinds.indexOf('arrived'));
    // The next session tells one shell again.
    const next = acted(advanceTo(acted(ended, { type: 'dismiss', at: 30 * MIN }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 30 * MIN }), 40 * MIN), { type: 'endFocus', at: 40 * MIN });
    expect(returnReport(next).map((l) => l.kind)).not.toContain('arrived');
  });
});

describe('marking (spec 06, Between shells)', () => {
  it('follows the highest open shell as its fall leaves it, unless set by hand; a fresh start on the shell attempted is set by hand', () => {
    const on = swarmedOn();
    expect(on.mark).toBe('highest');
    expect(swarmsTo(on)).toBe('samael');
    const fresh = acted(on, { type: 'mark', shell: 'gamaliel', at: 15 * MIN });
    expect(fresh.mark).toBe('gamaliel');
    expect(swarmsTo(fresh)).toBe('gamaliel');
    // Samael opens with Gamaliel's fall: marking it is following the highest again.
    expect(acted(fresh, { type: 'mark', shell: 'samael', at: 15 * MIN }).mark).toBe('highest');
    expect(permits(on, { type: 'mark', shell: 'aarab-zaraq' })).toEqual({ refused: true });
    expect(permits(on, { type: 'mark', shell: 'samael' })).toEqual({ refused: true });
  });

  it('kept by hand, flies there at the fall', () => {
    // Marked by hand, spread: the crafted Lilith follows no defeat of Propylaia, so play can't mark it afresh.
    const s = fellFrom({ ...lastCell(), mark: 'lilith' });
    expect(s.ladder.shell).toBe('lilith');
    expect(fallen(s)).toBe(false);
    expect(s.mark).toBe('lilith');
  });
});

describe('auto-swarm (#577)', () => {
  it('is turned on and off at any time once a shell has fallen, and is kept through a swarm', () => {
    expect(permits(advanceTo(initialState(5), 0), { type: 'setAutoSwarm', on: true })).toEqual({ refused: true });
    const fell = fallenLilith();
    expect(permits(fell, { type: 'setAutoSwarm', on: false })).toEqual({ refused: true });
    const on = acted(fell, { type: 'setAutoSwarm', on: true, at: 15 * MIN });
    expect(on.autoSwarm).toBe(true);
    // Turned on over a fallen shell it waits for the next heart: the swarm from here is still by hand.
    expect(advanceTo(on, 16 * MIN).ladder.shell).toBe('lilith');
    expect(swarmAt(on)).toMatchObject({ autoSwarm: true, ladder: { shell: 'gamaliel' } });
    expect(swarmAt(fell).autoSwarm).toBe(false);
    const focus = acted(on, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 15 * MIN });
    // In a session too (#589): turned off before the heart falls, the hive stays.
    expect(acted(focus, { type: 'setAutoSwarm', on: false, at: 15 * MIN })).toMatchObject({ autoSwarm: false, session: { mode: 'focus' } });
  });

  it('turned on during a session, takes the hive on the moment the heart falls (#589)', () => {
    const s = staysOn(lastCell());
    const begun = acted(advanceTo({ ...s, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 0 }] } }, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    expect(advanceTo(begun, 15 * MIN).ladder.shell).toBe('lilith');
    const on = acted(begun, { type: 'setAutoSwarm', on: true, at: 0 });
    expect(advanceTo(on, 15 * MIN)).toMatchObject({ ladder: { shell: 'gamaliel' }, session: { mode: 'focus' } });
  });

  it('counts this shell’s fall in the bounty of a next hive on it again (#589)', () => {
    const again = { ...lastCell(), mark: 'lilith' as const };
    expect(nextBounty(staysOn(again))).toBe(30);
    expect(nextBounty(again)).toBe(8);
    const { ladder } = lastCell();
    const beaten = { ...again, ladder: { ...ladder, defeats: [{ shell: 'lilith' as const, vows: {}, credited: 0 }] }, nextVows: { adamant: 1 as const } };
    // A vow not fulfilled there pays the first bounty again.
    expect(nextBounty(staysOn(beaten))).toBe(30);
  });

  it('is said in one line: where the hive goes the moment the heart falls, or that it stays', () => {
    const s = lastCell();
    expect(swarmLine(s)).toBe('The moment Lilith is banished, mid-session too, the hive swarms to Gamaliel.');
    expect(swarmLine(staysOn(s))).toBe('Once Lilith is banished the hive stays, until you swarm.');
    // Marked by hand, spread: the crafted Lilith follows no defeat of Propylaia, so play can't mark it afresh.
    expect(swarmLine({ ...s, mark: 'lilith' })).toBe('The moment Lilith is banished, mid-session too, the hive swarms to a fresh Lilith.');
    expect(swarmLine(fallenLilith())).toBe('Lilith is banished. The hive stays until you swarm.');
  });
});
