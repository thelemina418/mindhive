import { describe, expect, it } from 'vitest';
import { advance, bees, championEdges, championPostNow, championsAtWork, permits, room, shellOf, strikePlanOf, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { placed, saved } from './saved.test-helper';

const AT = 50 * 60_000;

/** 50 minutes saved (3,104 honey, her husks' scaffolds spent from it, #344) with an armoury standing on 0,1: room for one champion. The hive holds the Heart, 1,-1, 1,0, 0,1, 2,-2, 2,-1, 2,0, 1,1 and 0,2. */
const armed = (): GameState => placed(saved(), [['armoury', '0,1']], AT);

/** `state` in a focus session on h1 begun at its clock. */
const focused = (state: GameState): GameState => acted(state, { type: 'beginFocus', habit: 'h1', minutes: 50, at: state.clock! });

describe('training a champion (spec 04, The tended hive, Building kinds)', () => {
  it('trains one by hand from a soldier for 250 honey, as far as the armouries have room', () => {
    const s = armed();
    expect(room(s).champions).toBe(1);
    const one = acted(s, { type: 'train', at: AT });
    expect(one.hive.champions).toBe(1);
    expect(s.honey.sub(one.honey).toNumber()).toBe(250);
    expect(bees(one).soldiers + bees(one).workers).toBe(bees(s).soldiers + bees(s).workers - 1);
    expect(permits(one, { type: 'train' })).toEqual({ refused: true });
  });

  it('prices each next one ×1.8 for each the hive has', () => {
    const two = acted(armed(), { type: 'buyPoint', at: AT }, { type: 'place', kind: 'armoury', cell: '1,0', at: AT }, { type: 'train', at: AT });
    const before = two.honey;
    const after = acted(two, { type: 'train', at: AT });
    expect(before.sub(after.honey).toNumber()).toBe(450);
  });

  it('refuses with no armoury, and waits for the end of focus', () => {
    expect(permits(saved(), { type: 'train' })).toEqual({ refused: true });
    expect(permits(focused(armed()), { type: 'train' })).toEqual({ waits: 'focus' });
  });

  it('returns the champions past the room left to the soldiers when an armoury is taken down, the honey kept', () => {
    const one = acted(armed(), { type: 'train', at: AT });
    const down = acted(one, { type: 'takeDown', cell: '0,1', at: AT });
    expect(down.hive.champions).toBe(0);
    expect(bees(down).total).toBe(bees(one).total);
    expect(down.honey.eq(one.honey)).toBe(true);
  });
});

describe('♂’s level 1: room for one more champion (spec 07, The tended hive)', () => {
  /** `state` with ♂ at level 1: half an hour credited, spread as hours play could reach. */
  const marsOne = (state: GameState): GameState => ({ ...state, planetTime: { ...state.planetTime, Mars: 0.5 * 3600 } });

  it('lets the hive train one champion with no armoury standing, for honey as any champion', () => {
    const s = marsOne(saved());
    expect(Object.values(s.buildings)).not.toContain('armoury');
    expect(room(s).champions).toBe(1);
    const one = acted(s, { type: 'train', at: AT });
    expect(one.hive.champions).toBe(1);
    expect(s.honey.sub(one.honey).toNumber()).toBe(250);
    expect(permits(one, { type: 'train' })).toEqual({ refused: true });
  });

  it('adds its room to the armouries’', () => {
    expect(room(marsOne(armed())).champions).toBe(2);
  });

  it('puts its champion to work at the front in a session, the training trained by itself', () => {
    const one = advance(focused(marsOne(saved())), 1, 'focus');
    expect(one.hive.champions).toBe(1);
    expect(championsAtWork(one)).toBe(1);
  });
});

describe('the champions’ training (spec 04, The tended hive, Orders)', () => {
  it('trains one by itself in a session when an armoury has room, the honey covers it and there is a soldier', () => {
    const s = focused(armed());
    expect(s.orders.train).toBe(true);
    const one = advance(s, 1, 'focus');
    expect(one.hive.champions).toBe(1);
  });

  it('trains none with the tick box off, nor in tending', () => {
    const off = acted(armed(), { type: 'setTraining', on: false, at: AT });
    expect(advance(focused(off), 60, 'focus').hive.champions).toBe(0);
    expect(advance(armed(), 60, 'tending').hive.champions).toBe(0);
  });
});

describe('the champions at the front (spec 04, The tended hive, Building kinds)', () => {
  it('stand beside the push’s first cell and give each edge there one more soldier’s room each', () => {
    // The front, wide: the ×4 deposit 1,2 is struck first, from 1,1 (the warmer) and 0,2; 1,1's warmth reaches the most.
    const s = acted(armed(), { type: 'train', at: AT });
    expect(strikePlanOf(armed()).lead).toBe('1,2');
    expect(championPostNow(s)).toBe('1,1');
    // Edges from 1,1 and the held cells beside it: 1,1 → 1,2 and 2,1; 0,2 → 1,2 and 0,3; 2,0 → 2,1 and 3,-1. Six, one soldier more each.
    expect(room(s).soldiers).toBe(room(armed()).soldiers + 6);
    expect(room(s).use).toBe(room(armed()).use + 6);
  });

  it('widen the strike’s edges beside where they stand, read after the push’s order', () => {
    const before = strikePlanOf(armed());
    const s = acted(armed(), { type: 'train', at: AT });
    const after = strikePlanOf(s);
    // The lead is the cell the push points at either way; its edge from 1,1 takes one more soldier.
    expect(after.lead).toBe(before.lead);
    expect(after.room).toBe(before.room + 6);
    const may = (plan: typeof before, into: string, from: string) => plan.front.find((c) => c.key === into)!.edges.find((e) => e.from === from)!.may;
    expect(may(after, '1,2', '1,1')).toBe(may(before, '1,2', '1,1') + 1);
  });

  it('give an edge into a close elite none (the strike’s hook, for the elites)', () => {
    const edge = championEdges(shellOf(armed()), '0,1', 2, (key) => key === '1,1');
    expect(edge('0,2', '0,1')).toBe(2);
    expect(edge('1,1', '0,1')).toBe(0);
    expect(edge('2,-2', '1,-1')).toBe(0);
  });
});
