import { describe, expect, it } from 'vitest';
import { bees, combLine, combOf, harvestOrderOf, permits, swarm, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { crafted } from './ground.test-helper';

/** A new Lilith game (seed 5) whose 1,0, beside the Heart and held from the start, is a ×4 deposit, with `brood` bees. */
const deposit = (brood = 200): GameState => crafted({ '1,0': { yield: 4 } }, brood);

const raise = (cell = '1,0') => ({ type: 'raiseComb' as const, cell, at: 0 });

const worth = (s: GameState, key: string): number => harvestOrderOf(s).find((c) => c.key === key)!.worth;

describe('a comb, a deposit’s own build-up (spec 09, Honey)', () => {
  it('every held deposit has one at level 0, which reads its next level’s workers', () => {
    const s = deposit();
    expect(combOf(s, '1,0')).toBe(0);
    expect(combLine(s, '1,0')).toBe('Comb · level 0 · honey ×1 · next: 5 workers');
  });

  it('is raised in tending by giving up that level’s workers on the spot, for no honey', () => {
    const s = deposit();
    const raised = acted(s, raise());
    expect(combOf(raised, '1,0')).toBe(1);
    expect(bees(raised).total).toBe(bees(s).total - 5);
    expect(raised.honey).toEqual(s.honey);
    expect(combLine(raised, '1,0')).toBe('Comb · level 1 · honey ×1.3 · next: 13 workers');
  });

  it('asks ×2.6 the workers of the level before: 5, 13, 34, 88', () => {
    const s = acted(deposit(400), raise(), raise(), raise());
    expect(combOf(s, '1,0')).toBe(3);
    expect(bees(s).total).toBe(400 - 5 - 13 - 34);
    expect(combLine(s, '1,0')).toBe('Comb · level 3 · honey ×2.2 · next: 88 workers');
  });

  it('has no top level', () => {
    const s = acted(deposit(5000), raise(), raise(), raise(), raise(), raise(), raise());
    expect(combOf(s, '1,0')).toBe(6);
    expect(permits(s, raise())).toBe(true);
  });

  it('multiplies the deposit’s honey by 1.3 a level, and gives its cell no more places', () => {
    const s = deposit(400);
    const two = acted(s, raise(), raise());
    expect(worth(two, '1,0') / worth(s, '1,0')).toBeCloseTo(1.3 ** 2);
    expect(harvestOrderOf(two).find((c) => c.key === '1,0')!.places).toBe(4);
  });

  it('is refused off a held deposit, and while the hive has fewer workers than the level asks', () => {
    const s = deposit();
    // 0,1 is plain ground; the Heart is no deposit.
    expect(permits(s, raise('0,1'))).toEqual({ refused: true });
    expect(permits(s, raise('0,0'))).toEqual({ refused: true });
    // A deposit of the shell's.
    const unheld = crafted({ '3,0': { yield: 8 } });
    expect(permits(unheld, raise('3,0'))).toEqual({ refused: true });
    // Two bees: fewer than 5 workers.
    expect(permits(deposit(2), raise())).toEqual({ refused: true });
  });

  it('waits for tending', () => {
    const s = acted(deposit(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
    expect(permits(s, raise())).toEqual({ waits: 'focus' });
  });

  it('keeps its level on a cell the shell takes back, and the swarm clears it', () => {
    const s = acted(deposit(), raise());
    const lost: GameState = { ...s, map: { ...s.map, cells: { ...s.map.cells, '1,0': { ...s.map.cells['1,0']!, side: 'shell' } } } };
    expect(combOf(lost, '1,0')).toBe(1);
    expect(permits(lost, raise())).toEqual({ refused: true });
    const fell: GameState = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'lilith', vows: {}, credited: 0 }] } };
    expect(swarm(fell).combs).toEqual({});
  });
});
