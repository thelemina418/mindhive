import { describe, expect, it } from 'vitest';
import { apply, initialState, keyOf, nextAutoTarget, permits, type GameState } from './engine';
import { conquered, edited, focusing, habit, inBivouac, inBreather, laid, opened, owingReport, planned, scenario, swarmed, targeting, unsealed, withHoney, withSigns, withTide } from './scenario.test-helper';
import { SANCTUM } from './sanctum.test-helper';
import { D } from './num';

describe('the scenario builder', () => {
  it('swarmed(n) counts n swarms, with a history of n swarms and the jelly they paid', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), swarmed(3, 40));
    expect(s.swarms).toBe(3);
    expect(s.history.filter((e) => e.kind === 'swarm').map((e) => e.swarms)).toEqual([1, 2, 3]);
    expect(s.royalJelly.toNumber()).toBe(40);
    expect(s.bivouac).toBe(false);
    expect(s.heldSinceBivouac).toEqual([]);
  });

  it('swarmed clears what a swarm clears', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), withHoney(500), withTide(9), withSigns({ Leo: 1 }), swarmed(1));
    expect([s.honey.toNumber(), s.hiveHoney.toNumber(), s.tide.toNumber()]).toEqual([0, 0, 0]);
    expect(s.zodiac).toEqual({});
  });

  it('after conquered(...) the hive has a target whenever automatic targeting would give one', () => {
    const s = scenario(habit('Writing', 'Moon'), conquered(SANCTUM.Mercury.inner), conquered(SANCTUM.Mercury.cell));
    expect(s.unsealed).toEqual(['Mercury']);
    expect(s.hive.cells[keyOf(SANCTUM.Mercury.cell)]).toEqual({ kind: 'open' });
    expect(s.hive.target).toEqual(nextAutoTarget({ ...s, hive: { ...s.hive, target: null } }));
  });

  it('a state built by steps that act equals the same actions applied by hand', () => {
    const byHand = [
      { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 },
      { type: 'setPlan', length: 50, at: 0 },
      { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 },
      { type: 'target', cell: { q: 2, r: -1 }, at: 0 },
      { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 },
    ] as const;
    const built = scenario(habit('Writing', 'Moon'), planned({ length: 50 }), laid({ '1,0': 'Sol' }), targeting({ q: 2, r: -1 }), focusing(25));
    expect(built).toEqual(byHand.reduce<GameState>(apply, initialState()));
  });

  it('a step that acts throws when the engine refuses the action', () => {
    expect(() => scenario(targeting({ q: 3, r: 3 }))).toThrow(/refused/);
  });

  it('opened cells are open but not conquered', () => {
    const s = scenario(opened({ q: 1, r: 0 }));
    expect(s.hive.cells['1,0']).toEqual({ kind: 'open' });
    expect(s.hive.conquered).not.toContain('1,0');
  });

  it('withHoney sets the honey in hand, with hive honey at least as much', () => {
    const s = scenario(withHoney(500));
    expect(s.honey.toNumber()).toBe(500);
    expect(s.hiveHoney.toNumber()).toBe(500);
  });

  it('unsealing ☿ grants its Conduit, as conquering its sanctum does', () => {
    expect(scenario(unsealed('Mercury')).hive.allowance.sigils.Conduit).toBe(1);
  });

  it('inBivouac swarms into the bivouac', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), inBivouac());
    expect(s.bivouac).toBe(true);
    expect(permits(s, { type: 'found' })).toBe(true);
  });

  it('inBreather runs a session to its plan and takes the breather it banks', () => {
    const s = scenario(inBreather());
    expect(s.session.mode).toBe('breather');
    expect(s.breather?.length).toBe(300);
  });

  it('owingReport leaves an honesty report owed, in tending', () => {
    const s = scenario(owingReport());
    expect(s.honesty).not.toBeNull();
    expect(s.session.mode).toBe('tending');
  });

  it('edited applies its change as given, deriving nothing', () => {
    const s = scenario(edited((s) => ({ ...s, honey: D(3) })));
    expect(s.honey.toNumber()).toBe(3);
    expect(s.hiveHoney.toNumber()).toBe(0);
  });
});
