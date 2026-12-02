/** The bivouac (spec 13, ADR 0010): the pause between a swarm and the next hive's founding, where royal jelly is spent. */
import { describe, expect, it } from 'vitest';
import { apply, generateHive, hexOf, initialState, queenCost, reveal, ring, TUNING, type GameState } from './engine';
import { D, eq } from './num';

/** A first hive past ☿ and ♀, in tending, holding `jelly` royal jelly: ready to swarm. */
const readyToSwarm = (jelly = 0): GameState => reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'], royalJelly: D(jelly) });

const swarm = (s: GameState, at = 0) => apply(s, { type: 'swarm', at });
const found = (s: GameState, at = 0) => apply(s, { type: 'found', at });

describe('swarm → bivouac → found', () => {
  it('a swarm enters the bivouac: no honey, the next hive laid out from its seed with nothing bought applied', () => {
    const bivouac = swarm(readyToSwarm(1e6));
    expect(bivouac.bivouac).toBe(true);
    expect(eq(bivouac.honey, 0)).toBe(true);
    expect(bivouac.hive).toEqual(generateHive(bivouac.seed, 1, ['Mercury', 'Venus']));
  });

  it('founding leaves the bivouac with the hive furnished from the Queen row bought there, and starting honey', () => {
    let s = swarm(readyToSwarm(1e6));
    s = apply(s, { type: 'buyQueen', item: 'kit', max: false, at: 0 });
    s = apply(s, { type: 'buyQueen', item: 'startingHoney', max: false, at: 0 });
    s = apply(s, { type: 'buyQueen', item: 'conduit', max: false, at: 0 });
    const founded = found(s);
    expect(founded.bivouac).toBe(false);
    expect(founded.seed).toBe(s.seed);
    expect(founded.honey.toNumber()).toBe(TUNING.queen.startingHoney.honey);
    // ☿'s permanent Conduit, and the one bought.
    expect(founded.hive.allowance.sigils.Conduit).toBe(2);
    const opened = Object.keys(founded.hive.cells).filter((k) => founded.hive.cells[k]!.kind === 'open' && s.hive.cells[k]!.kind !== 'open');
    expect(opened).toHaveLength(1);
    expect(ring(hexOf(opened[0]!))).toBe(1);
  });

  it('founding is refused outside the bivouac: the very same state', () => {
    const s = readyToSwarm();
    expect(found(s)).toBe(s);
  });
});

describe('the Queen row', () => {
  it('is bought in the bivouac', () => {
    const s = swarm(readyToSwarm(1e6));
    expect(apply(s, { type: 'buyQueen', item: 'multiplier', max: false, at: 0 }).queen.multiplier).toBe(1);
  });

  it('is refused outside the bivouac: the very same state', () => {
    const s = readyToSwarm(1e6);
    expect(queenCost(s, 'multiplier')).not.toBeNull();
    expect(apply(s, { type: 'buyQueen', item: 'multiplier', max: false, at: 0 })).toBe(s);
    expect(apply(s, { type: 'buyQueen', item: 'multiplier', max: true, at: 0 })).toBe(s);
  });
});

describe('in the bivouac', () => {
  const habit = (s: GameState) => apply(s, { type: 'createHabit', name: 'Writing', planet: 'Mercury', at: 0 });
  const bivouac = (): GameState => swarm(habit(readyToSwarm()));

  it('no focus session begins', () => {
    const s = bivouac();
    expect(apply(s, { type: 'beginFocus', habit: s.habits[0]!.id, minutes: 25, at: 0 })).toBe(s);
  });

  it('no breather begins, and a banked breather stays banked', () => {
    const s = reveal({ ...bivouac(), banked: 300 });
    expect(apply(s, { type: 'takeBreather', at: 0 })).toBe(s);
    expect(found(s).banked).toBe(300);
  });

  it('the hive cannot be laid out, targeted, bought for or swarmed again', () => {
    const s = reveal({ ...bivouac(), honey: D(1e9) });
    const cell = { q: 1, r: 0 };
    expect(apply(s, { type: 'place', variety: 'Sol', cell, at: 0 })).toBe(s);
    expect(apply(s, { type: 'target', cell: { q: 1, r: -1 }, at: 0 })).toBe(s);
    expect(apply(s, { type: 'buySign', sign: 'Leo', max: false, at: 0 })).toBe(s);
    expect(apply(s, { type: 'swarm', at: 0 })).toBe(s);
  });

  it('the Plan stays as it was: it is written only for a session to begin', () => {
    const s = bivouac();
    expect(apply(s, { type: 'setPlan', habit: s.habits[0]!.id, length: 50, at: 0 })).toBe(s);
  });

  it('settings and habits still change', () => {
    const s = bivouac();
    expect(apply(s, { type: 'setMute', on: true, at: 0 }).mute).toBe(true);
    expect(apply(s, { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 }).habits).toHaveLength(2);
    expect(apply(s, { type: 'reattune', habit: 'h1', planet: 'Venus', at: 0 }).habits[0]!.planet).toBe('Venus');
  });

  it('founding records the planets holding a habit: a planet emptied afterwards waits for the next bivouac', () => {
    const founded = found(bivouac());
    expect(founded.heldSinceBivouac).toEqual(['Mercury']);
    const emptied = apply(founded, { type: 'archiveHabit', habit: 'h1', at: 0 });
    expect(apply(emptied, { type: 'createHabit', name: 'Reading', planet: 'Mercury', at: 0 })).toBe(emptied);
  });
});

describe('a new game', () => {
  it('is not in the bivouac', () => {
    expect(initialState().bivouac).toBe(false);
  });
});
