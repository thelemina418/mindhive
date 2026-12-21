import { describe, expect, it } from 'vitest';
import { advanceTo, apply, fallen, goal, grimoireEntries, returnReport, initialState, layOut, maySwarm, permits, shellById, showsSwarm, swarmAsks, swarmLine, swarmsTo, DEFAULT_ORDERS, shortestBeeline, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld, held, lastCell, unscouted } from './ground.test-helper';
import { placed, saved, savedMore } from './saved.test-helper';
import { D } from './num';

const MIN = 60_000;

/** Lilith's last cell taken in a 15-minute untimed session (banking a breather), the report dismissed at 15 minutes: with Gamaliel scouted (the highest open, by default) the hive is on her by then. */
const fellFrom = (s: GameState): GameState => {
  const begun = acted(advanceTo(s, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN });
};
const swarmedOn = (): GameState => fellFrom(lastCell());
/** The same fall with no shell scouted: the hive stays on fallen Lilith. */
const fallenLilith = (): GameState => fellFrom(unscouted(lastCell()));

/**
 * Gamaliel standing, mid-attempt, after a defeat of Lilith: 80 minutes of
 * Lilith's play (her map serves; only the shell named changes nothing here
 * but what the swarm reads), honey saved, a level of stingers and two points
 * bought, a nursery standing, an armoury standing with a level ordered and a
 * champion trained, a lodge site marked, the orders changed and a beeline drawn to 9,0 over the aim heart, its held cells built
 * up. The defeat is spread over the state: no play reaches a second shell cheaply; so is 2,0, held
 * by hand, since the hive takes no ground in that time now (#340).
 */
function standing(): GameState {
  const s = alsoHeld(saved(80), '2,0');
  const ladder = { shell: 'lilith' as const, defeats: [{ shell: 'lilith' as const, vows: {}, credited: 0 }], completions: [], reliquaries: {} };
  const at = s.clock!;
  const tended = acted(
    placed(acted({ ...s, ladder }, { type: 'buyPropolis', at }, { type: 'buyPropolis', at }), [['nursery', '1,0'], ['armoury', '0,1'], ['lodge', '9,0']], at),
    { type: 'train', at },
    { type: 'buyLevel', kind: 'stingers', at },
    { type: 'setCastes', soldiers: 50, at },
    { type: 'setAim', aim: 'heart', at },
  );
  const lined = acted(tended, { type: 'setBeeline', beeline: shortestBeeline(tended, '9,0'), at });
  const more = savedMore(lined, 10);
  return acted(more, { type: 'orderLevel', cell: '0,1', at: more.clock! });
}

const swarmAt = (s: GameState): GameState => acted(s, { type: 'swarm', at: s.clock ?? 0 });

describe('the swarm by itself (spec 06, Between shells)', () => {
  it('flies to the highest open shell the moment her heart falls, its layout drawn from a seed derived from the last', () => {
    const before = lastCell();
    const s = swarmedOn();
    expect(s.ladder.shell).toBe('gamaliel');
    expect(s.ladder.defeats.map((d) => d.shell)).toEqual(['lilith']);
    expect(s.map.seed).not.toBe(before.map.seed);
    // Her layout, played on since the swarm for what was left of the session.
    expect(Object.keys(s.map.cells)).toEqual(Object.keys(layOut(s.map.seed, shellById('gamaliel')).cells));
    // Purely: the same fall swarms to the same seed.
    expect(swarmedOn().map.seed).toBe(s.map.seed);
    expect(fallen(s)).toBe(false);
    expect(goal(s)).toBe("Take Gamaliel's heart");
  });

  it('keeps a banked breather banked', () => {
    const s = swarmedOn();
    expect(s.banked).not.toBeNull();
  });

  it('stays on her with nothing scouted, her husks stopped, until her every cell is taken', () => {
    const s = fallenLilith();
    expect(s.ladder.shell).toBe('lilith');
    expect(fallen(s)).toBe(true);
  });

  it('brings Swarm, Scout, Kit and Ladder into the Grimoire', () => {
    const names = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(names(lastCell())).not.toContain('Swarm');
    expect(names(swarmedOn())).toEqual(expect.arrayContaining(['Swarm', 'Scout', 'Kit', 'Ladder']));
  });
});

describe('swarm by hand (spec 06, Swarm)', () => {
  it('is refused before any defeat', () => {
    const s = advanceTo(initialState(5), 0);
    expect(showsSwarm(s)).toBe(false);
    expect(permits(s, { type: 'swarm' })).toEqual({ refused: true });
    expect(apply(s, { type: 'swarm', at: 0 })).toBe(s);
  });

  it('asks for a shell scouted, and is refused in focus and in a breather', () => {
    const fell = fallenLilith();
    expect(showsSwarm(fell)).toBe(true);
    expect(maySwarm(fell)).toBe(false);
    expect(permits(fell, { type: 'swarm' })).toEqual({ refused: true });
    const scouting = acted(fell, { type: 'scout', shell: 'gamaliel', at: 15 * MIN });
    expect(permits(scouting, { type: 'swarm' })).toBe(true);
    const focus = acted(scouting, { type: 'beginFocus', habit: null, minutes: null, at: 15 * MIN });
    expect(permits(focus, { type: 'swarm' })).toEqual({ waits: 'focus' });
    expect(apply(focus, { type: 'swarm', at: 15 * MIN })).toBe(focus);
    const breather = acted(scouting, { type: 'takeBreather', at: 15 * MIN });
    expect(permits(breather, { type: 'swarm' })).toEqual({ waits: 'breather' });
  });

  it('asks once from a shell that stands, naming where it flies: the highest open shell then, a fresh start on her while she is it (spec 06, Made exact by #443)', () => {
    const s = standing();
    expect(swarmAsks(s)).toBe('Swarm to Gamaliel · Lilith stands · no bounty');
    expect(swarmAsks(acted(s, { type: 'scout', shell: 'lilith', at: s.clock! }))).toBe('Swarm to a fresh Lilith · Lilith stands · no bounty');
    // On Gamaliel, the highest open shell: her fall would swarm on to Samael, a swarm by hand now starts her afresh, and says so.
    const on = swarmedOn();
    expect(swarmLine(on)).toBe('Swarms to Samael when Gamaliel falls');
    expect(swarmAsks(on)).toBe('Swarm to a fresh Gamaliel · Gamaliel stands · no bounty');
    expect(swarmAt(on).ladder.shell).toBe('gamaliel');
    expect(swarmAsks(fallenLilith())).toBeNull();
  });

  it('flies to the shell scouted, Lilith again included', () => {
    const fell = fallenLilith();
    const again = swarmAt(acted(fell, { type: 'scout', shell: 'lilith', at: 15 * MIN }));
    expect(again.ladder.shell).toBe('lilith');
    expect(fallen(again)).toBe(false);
    expect(again.map.seed).not.toBe(fell.map.seed);
  });

  it('clears strength, buildings, sites, ground held, the cells’ levels and the hive’s life, and starts the honey afresh', () => {
    const s = standing();
    expect(s.honey.gt(0)).toBe(true);
    expect(Object.keys(s.buildings)).not.toHaveLength(0);
    expect(held(s).length).toBeGreaterThan(4);
    expect(s.levels).not.toEqual({});
    const b = swarmAt(s);
    expect(b.ladder.shell).toBe('gamaliel');
    // Back to the 160 every attempt starts with (#340).
    expect(b.honey).toEqual(D(160));
    expect(b.strength).toEqual(initialState().strength);
    expect(b.buildings).toEqual({});
    // The four cells every attempt begins on, and Regnum's one since Lilith has fallen (spec 06, Virtues).
    expect(b.regnum).toHaveLength(1);
    expect(held(b)).toHaveLength(4 + 1);
    expect(s.sites).not.toEqual({});
    expect(b.sites).toEqual({});
    expect(b.temenos).toBe('none');
    expect(b.levels).toEqual({});
    expect(s.hive.champions).toBeGreaterThan(0);
    expect(b.hive).toEqual(initialState().hive);
    expect(b.buildingLevels).toEqual({});
  });

  it('keeps jelly, defeats, planet time, habits, history, intentions, deeds, and the aim; clears the beeline; a standing shell pays nothing', () => {
    const s = acted(standing(), { type: 'setIntention', habit: 'h1', minutes: 30, at: 0 });
    const b = swarmAt(s);
    expect(b.jelly).toEqual(s.jelly);
    expect(b.ladder.defeats).toEqual(s.ladder.defeats);
    expect(b.credited).toBe(s.credited);
    expect(b.planetTime).toEqual(s.planetTime);
    expect(b.habits).toEqual(s.habits);
    expect(b.history).toEqual(s.history);
    expect(b.intentions).toEqual(s.intentions);
    expect(b.deeds).toEqual(s.deeds);
    // The caste mix and the build-up order start afresh; the beeline is cleared, and the aim goes back to the one it was drawn over.
    expect(s.orders.buildUp).not.toEqual([]);
    expect(s.orders).toMatchObject({ aim: 'beeline', beeline: { was: 'heart' } });
    expect(b.orders).toEqual({ ...DEFAULT_ORDERS, aim: 'heart', beeline: null });
  });
});

describe('the return report of a session the hive swarmed in (spec 06, Between shells)', () => {
  it('tells both halves: the fall and what changed on her, then the new shell’s lines under `arrived`', () => {
    const begun = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    const ended = acted(advanceTo(begun, 30 * MIN), { type: 'endFocus', at: 30 * MIN });
    const lines = returnReport(ended);
    const kinds = lines.map((l) => l.kind);
    expect(lines[0]).toEqual({ kind: 'falls', name: 'Lilith falls', value: '1 min in', detail: null });
    expect(kinds.indexOf('bounty')).toBeLessThan(kinds.indexOf('arrived'));
    expect(lines[kinds.indexOf('arrived')]).toEqual({ kind: 'arrived', name: 'Gamaliel', value: 'arrived 30 min ago', detail: null });
    // Each half has its own ground line.
    expect(kinds.filter((k) => k === 'ground')).toHaveLength(2);
    // The next session tells one shell again.
    const next = acted(advanceTo(acted(ended, { type: 'dismiss', at: 30 * MIN }, { type: 'beginFocus', habit: null, minutes: null, at: 30 * MIN }), 40 * MIN), { type: 'endFocus', at: 40 * MIN });
    expect(returnReport(next).map((l) => l.kind)).not.toContain('arrived');
  });
});

describe('scouting (spec 06, Between shells)', () => {
  it('follows the highest open shell as her fall leaves it, unless set by hand; a fresh start on the shell attempted is set by hand', () => {
    const on = swarmedOn();
    expect(on.scout).toBe('highest');
    expect(swarmsTo(on)).toBe('samael');
    const fresh = acted(on, { type: 'scout', shell: 'gamaliel', at: 15 * MIN });
    expect(fresh.scout).toBe('gamaliel');
    expect(swarmsTo(fresh)).toBe('gamaliel');
    // Samael opens with Gamaliel's fall: scouting her is following the highest again.
    expect(acted(fresh, { type: 'scout', shell: 'samael', at: 15 * MIN }).scout).toBe('highest');
    expect(acted(fresh, { type: 'scout', shell: null, at: 15 * MIN }).scout).toBe('none');
    expect(permits(on, { type: 'scout', shell: 'aarab-zaraq' })).toEqual({ refused: true });
    expect(permits(on, { type: 'scout', shell: 'samael' })).toEqual({ refused: true });
  });

  it('kept by hand, flies there at the fall', () => {
    // Scouted by hand, spread: the crafted Lilith follows no defeat of Propylaia, so play can't scout her afresh.
    const s = fellFrom({ ...lastCell(), scout: 'lilith' });
    expect(s.ladder.shell).toBe('lilith');
    expect(fallen(s)).toBe(false);
    expect(s.scout).toBe('lilith');
  });
});

describe('the Swarm line (spec 06, Guardrails)', () => {
  it('says where the hive goes and when', () => {
    const s = lastCell();
    expect(swarmLine(s)).toBe('Swarms to Gamaliel when Lilith falls');
    expect(swarmLine(unscouted(s))).toBe('Stays when Lilith falls');
    // Scouted by hand, spread: the crafted Lilith follows no defeat of Propylaia, so play can't scout her afresh.
    expect(swarmLine({ ...s, scout: 'lilith' })).toBe('Swarms to a fresh Lilith when Lilith falls');
    const fell = fallenLilith();
    expect(swarmLine(fell)).toBe('Scout a shell to swarm');
    expect(swarmLine(acted(fell, { type: 'scout', shell: 'gamaliel', at: 15 * MIN }))).toBe('Swarm to Gamaliel');
  });
});
