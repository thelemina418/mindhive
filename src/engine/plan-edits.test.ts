import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, permits, planReadout, type Action, type GameState } from './engine';
import { acted, focusing, habited } from './cadence.test-helper';

const add = (kind: 'comb' | 'fort'): Action => ({ type: 'addToPlan', kind, at: 0 });
const remove = (index: number): Action => ({ type: 'removeFromPlan', index, at: 0 });
const move = (from: number, to: number): Action => ({ type: 'movePlanItem', from, to, at: 0 });

const MIN = 60_000;

/**
 * A fresh game's plan, `comb · fort · comb`, with its next mark moved on to
 * index `n` by deployment: its first focus session ended once the comb has
 * deployed (at about 4 minutes, ended at 6), or the fort too (at about 8½,
 * ended at 10, which banks a breather).
 */
function markedAt(n: 1 | 2): GameState {
  const at = (n === 1 ? 6 : 10) * MIN;
  return acted(advanceTo(focusing(50), at), { type: 'endFocus', at }, { type: 'dismiss', at });
}

describe('editing the build plan (spec 04, Tending the buildings)', () => {
  it('adds a kind to the end', () => {
    const s = acted(habited(), add('fort'));
    expect(s.buildPlan).toEqual({ kinds: ['comb', 'fort', 'comb', 'fort'], next: 0 });
  });

  it('refuses a ninth kind', () => {
    const full = acted(habited(), add('comb'), add('comb'), add('comb'), add('comb'), add('fort'));
    expect(full.buildPlan.kinds).toHaveLength(8);
    expect(permits(full, { type: 'addToPlan', kind: 'comb' })).toEqual({ refused: true });
    expect(apply(full, add('comb'))).toBe(full);
  });

  it('removes a kind', () => {
    expect(acted(habited(), remove(1)).buildPlan).toEqual({ kinds: ['comb', 'comb'], next: 0 });
    expect(permits(habited(), { type: 'removeFromPlan', index: 3 })).toEqual({ refused: true });
    expect(permits(habited(), { type: 'removeFromPlan', index: -1 })).toEqual({ refused: true });
  });

  it('moves a kind to an index', () => {
    expect(acted(habited(), move(1, 0)).buildPlan.kinds).toEqual(['fort', 'comb', 'comb']);
    expect(acted(habited(), move(0, 2)).buildPlan.kinds).toEqual(['fort', 'comb', 'comb']);
    expect(acted(habited(), move(1, 2)).buildPlan.kinds).toEqual(['comb', 'comb', 'fort']);
    for (const [from, to] of [
      [1, 1],
      [0, 3],
      [3, 0],
      [0.5, 1],
    ] as const)
      expect(permits(habited(), { type: 'movePlanItem', from, to })).toEqual({ refused: true });
  });

  it('refuses a move that changes nothing: a kind past its twin with the mark elsewhere', () => {
    // `comb · comb · fort`, marked on the fort: swapping the combs leaves the plan as it was.
    const twins = acted(markedAt(1), move(1, 2));
    expect(twins.buildPlan).toEqual({ kinds: ['comb', 'comb', 'fort'], next: 2 });
    expect(permits(twins, { type: 'movePlanItem', from: 0, to: 1 })).toEqual({ refused: true });
    // Moving a comb past the marked one moves the mark, so it does change something.
    expect(acted(twins, move(0, 2)).buildPlan).toEqual({ kinds: ['comb', 'fort', 'comb'], next: 1 });
  });

  it('waits for the end of focus and of breathers', () => {
    const s = focusing(50);
    const breather = acted(markedAt(2), { type: 'takeBreather', at: 10 * MIN });
    for (const intent of [{ type: 'addToPlan', kind: 'comb' }, { type: 'removeFromPlan', index: 0 }, { type: 'movePlanItem', from: 0, to: 1 }] as const) {
      expect(permits(s, intent)).toEqual({ waits: 'focus' });
      expect(permits(breather, intent)).toEqual({ waits: 'breather' });
    }
  });
});

describe('the next mark through edits (spec 04, Tending the buildings)', () => {
  it('stays on its kind when a kind before it is removed or moved', () => {
    // Marked on the fort (index 1).
    expect(acted(markedAt(1), remove(0)).buildPlan).toEqual({ kinds: ['fort', 'comb'], next: 0 });
    expect(acted(markedAt(1), remove(2)).buildPlan).toEqual({ kinds: ['comb', 'fort'], next: 1 });
    expect(acted(markedAt(1), move(2, 0)).buildPlan).toEqual({ kinds: ['comb', 'comb', 'fort'], next: 2 });
    expect(acted(markedAt(1), move(1, 0)).buildPlan).toEqual({ kinds: ['fort', 'comb', 'comb'], next: 0 });
    expect(acted(markedAt(1), add('comb')).buildPlan.next).toBe(1);
  });

  it('moves to the kind after a removed marked kind, cycling', () => {
    expect(acted(markedAt(1), remove(1)).buildPlan).toEqual({ kinds: ['comb', 'comb'], next: 1 });
    expect(acted(markedAt(2), remove(2)).buildPlan).toEqual({ kinds: ['comb', 'fort'], next: 0 });
  });

  it('rests at 0 on an emptied plan, and an emptied plan deploys nothing while the hive plays on', () => {
    const empty = acted(habited(), remove(0), remove(0), remove(0));
    expect(empty.buildPlan).toEqual({ kinds: [], next: 0 });
    expect(permits(empty, { type: 'removeFromPlan', index: 0 })).toEqual({ refused: true });
    const played = advance(acted(empty, { type: 'beginFocus', habit: 'h1', minutes: 180, at: 0 }), 3 * 3600, 'focus');
    expect(played.buildings).toEqual({});
    expect(played.hive.cellsTaken).toBeGreaterThan(0);
    // Adding to the emptied plan marks the new kind.
    expect(acted(empty, add('fort')).buildPlan).toEqual({ kinds: ['fort'], next: 0 });
  });
});

describe('the build plan readout (spec 04, UI)', () => {
  it('lists the kinds in order with their price and points, the next marked, and the allowance', () => {
    expect(planReadout(markedAt(2))).toEqual({
      kinds: [
        { kind: 'comb', price: '150 honey', points: '1 point', next: false },
        { kind: 'fort', price: '400 honey', points: '2 points', next: false },
        { kind: 'comb', price: '150 honey', points: '1 point', next: true },
      ],
      allowance: '3 of 3',
    });
    expect(planReadout(acted(habited(), remove(0), remove(0), remove(0)))).toEqual({ kinds: [], allowance: '0 of 3' });
  });
});
