import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, fallen, goal, grimoireEntries, heartOf, initialState, layOut, mapCells, permits, shellById, showsSwarm, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld, held, lastCell } from './ground.test-helper';
import { placed, saved, savedMore } from './saved.test-helper';
import { D } from './num';

const MIN = 60_000;

/** Lilith fallen in a 15-minute untimed session (banking a breather), the report dismissed at 15 minutes. */
const fallenLilith = (): GameState => {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN });
};

/**
 * Gamaliel standing, mid-attempt, after a defeat of Lilith: 80 minutes of
 * Lilith's play (her map serves; only the shell named changes nothing here
 * but what the swarm reads), honey saved, a level of stingers and two points
 * bought, a nursery standing, an armoury standing with a level ordered and a
 * champion trained, a lodge site marked, the orders changed and a rally marker set, its held cells built
 * up. The defeat is spread over the state: no play reaches a second shell cheaply; so is 2,0, held
 * by hand, since the hive takes no ground in that time now (#340).
 */
function standing(): GameState {
  const s = alsoHeld(saved(80), '2,0');
  const ladder = { shell: 'lilith' as const, defeats: [{ shell: 'lilith' as const, vows: [], credited: 0 }] };
  const at = s.clock!;
  const tended = acted(
    placed(acted({ ...s, ladder }, { type: 'buyPropolis', at }, { type: 'buyPropolis', at }), [['nursery', '1,0'], ['armoury', '0,1'], ['lodge', '9,0']], at),
    { type: 'train', at },
    { type: 'buyLevel', kind: 'stingers', at },
    { type: 'setCastes', soldiers: 50, at },
    { type: 'setAim', aim: 'heart', at },
    { type: 'setRally', rally: '9,0', at },
  );
  const more = savedMore(tended, 10);
  return acted(more, { type: 'orderLevel', cell: '0,1', at: more.clock! });
}

const swarmAt = (s: GameState): GameState => acted(s, { type: 'swarm', at: s.clock ?? 0 });

describe('swarm (spec 06, Swarm)', () => {
  it('is refused before any defeat', () => {
    const s = advanceTo(initialState(5), 0);
    expect(showsSwarm(s)).toBe(false);
    expect(permits(s, { type: 'swarm' })).toEqual({ refused: true });
    expect(apply(s, { type: 'swarm', at: 0 })).toBe(s);
  });

  it('is offered once a shell has fallen, and refused in focus and in a breather', () => {
    const fell = fallenLilith();
    expect(showsSwarm(fell)).toBe(true);
    expect(permits(fell, { type: 'swarm' })).toBe(true);
    const focus = acted(fell, { type: 'beginFocus', habit: null, minutes: null, at: 15 * MIN });
    expect(permits(focus, { type: 'swarm' })).toEqual({ waits: 'focus' });
    expect(apply(focus, { type: 'swarm', at: 15 * MIN })).toBe(focus);
    const breather = acted(fell, { type: 'takeBreather', at: 15 * MIN });
    expect(permits(breather, { type: 'swarm' })).toEqual({ waits: 'breather' });
    expect(apply(breather, { type: 'swarm', at: 15 * MIN })).toBe(breather);
  });

  it('is refused in the bivouac', () => {
    const bivouac = swarmAt(fallenLilith());
    expect(bivouac.bivouac).not.toBeNull();
    expect(showsSwarm(bivouac)).toBe(false);
    expect(permits(bivouac, { type: 'swarm' })).toEqual({ refused: true });
  });

  it('from a defeated shell opens the bivouac on the next shell up, its layout drawn from a seed derived from the last', () => {
    const fell = fallenLilith();
    const b = swarmAt(fell);
    expect(b.bivouac).toEqual({ shell: 'gamaliel', vows: [] });
    expect(b.ladder.shell).toBe('gamaliel');
    expect(b.map.seed).not.toBe(fell.map.seed);
    expect(b.map).toEqual(layOut(b.map.seed, shellById('gamaliel')));
    // Purely: the same state swarms to the same seed.
    expect(swarmAt(fell).map.seed).toBe(b.map.seed);
  });

  it('clears strength, buildings, sites, ground held, the cells’ levels and the hive’s life, and starts the honey afresh', () => {
    const s = standing();
    expect(s.honey.gt(0)).toBe(true);
    expect(Object.keys(s.buildings)).not.toHaveLength(0);
    expect(held(s).length).toBeGreaterThan(4);
    expect(s.levels).not.toEqual({});
    const b = swarmAt(s);
    // Back to the 160 every attempt starts with (#340), what leaving the bivouac begins from.
    expect(b.honey).toEqual(D(160));
    expect(b.strength).toEqual(initialState().strength);
    expect(b.buildings).toEqual({});
    expect(held(b)).toHaveLength(4);
    expect(s.sites).not.toEqual({});
    expect(b.sites).toEqual({});
    expect(b.temenos).toBe('none');
    expect(b.levels).toEqual({});
    expect(s.hive.champions).toBeGreaterThan(0);
    expect(b.hive).toEqual(initialState().hive);
    expect(b.buildingLevels).toEqual({});
  });

  it('keeps jelly, defeats, planet time, habits, history, intentions, the Grimoire, deeds and the orders; a standing shell pays nothing', () => {
    const s = acted(standing(), { type: 'setIntention', habit: 'h1', minutes: 30, at: 0 });
    const b = swarmAt(s);
    expect(b.jelly).toEqual(s.jelly);
    expect(b.ladder.defeats).toEqual(s.ladder.defeats);
    expect(b.credited).toBe(s.credited);
    expect(b.planetTime).toEqual(s.planetTime);
    expect(b.habits).toEqual(s.habits);
    expect(b.history).toEqual(s.history);
    expect(b.intentions).toEqual(s.intentions);
    expect(b.grimoire.seen).toEqual(s.grimoire.seen);
    expect(b.deeds).toEqual(s.deeds);
    // The build-up order names buildings the swarm clears: it is emptied.
    expect(s.orders.buildUp).not.toEqual([]);
    expect(b.orders).toEqual({ ...s.orders, buildUp: [] });
  });

  it('keeps a banked breather banked, and stops tribute', () => {
    const fell = fallenLilith();
    expect(fell.banked).not.toBeNull();
    const b = swarmAt(fell);
    expect(b.banked).toBe(fell.banked);
    expect(fallen(b)).toBe(false);
    expect(goal(b)).toBe("Take Gamaliel's heart");
  });

  it('brings Swarm, Bivouac and Ladder into the Grimoire', () => {
    const fell = fallenLilith();
    const names = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(names(fell)).not.toContain('Swarm');
    const b = swarmAt(fell);
    expect(names(b)).toEqual(expect.arrayContaining(['Swarm', 'Bivouac', 'Ladder']));
  });
});

describe('the bivouac (spec 06, The bivouac)', () => {
  it('lets time pass with nothing changed, `advance` in focus included', () => {
    const b = swarmAt(fallenLilith());
    expect(advance(b, 3600, 'focus')).toBe(b);
    expect(advance(b, 3600, 'breather')).toBe(b);
    expect(advanceTo(b, b.clock! + 3_600_000)).toEqual({ ...b, clock: b.clock! + 3_600_000 });
  });

  it('refuses focus and breathers, and the banked breather stays banked', () => {
    const b = swarmAt(fallenLilith());
    expect(permits(b, { type: 'beginFocus', habit: null, minutes: null })).toEqual({ refused: true });
    expect(permits(b, { type: 'takeBreather' })).toEqual({ refused: true });
    expect(b.banked).not.toBeNull();
  });

  it('shows the chosen shell’s layout: all its cells, its heart standing', () => {
    const b = swarmAt(fallenLilith());
    expect(Object.keys(b.map.cells)).toHaveLength(mapCells(shellById('gamaliel')).length);
    expect(b.map.cells[heartOf(shellById('gamaliel'))]?.side).toBe('shell');
  });
});
