import { describe, expect, it } from 'vitest';
import { wholeLadder, aimInEffect, beelineInEffect, aimReadout, permits, shortestBeeline, strikes, type GameState } from './engine';
import { fallInto, MARK, onChoronzon } from './choronzon.test-helper';
import { untimedSession } from './climb.test-helper';
import { army, lastCell } from './ground.test-helper';
import { NO_BUILDINGS } from './state';

// What is past early access's end (#630) is tested as it will be.
wholeLadder();

const MIN = 60_000;

/** `state` holding a beeline to `MARK` by hand, as no play on Choronzon can (a save written by hand): the shortest one on that ground. */
const lined = (state: GameState): GameState => ({ ...state, orders: { ...state.orders, aim: 'beeline', beeline: { cells: shortestBeeline(state, MARK)!, was: 'wide' } } });

describe('Choronzon scatters the beeline (spec 08, Choronzon and the supernal shells)', () => {
  it('arrives with none: the swarm to the shell clears it, and the aim goes back to what it was drawn over', () => {
    const s = onChoronzon();
    expect(s.ladder.shell).toBe('choronzon');
    expect(s.orders).toMatchObject({ aim: 'heart', beeline: null });
  });

  it('refuses drawing one, or choosing the aim beeline, on the shell', () => {
    const s = onChoronzon();
    expect(shortestBeeline(s, MARK)).not.toBeNull();
    expect(permits(s, { type: 'setBeeline', beeline: shortestBeeline(s, MARK) })).not.toBe(true);
    expect(permits(s, { type: 'setAim', aim: 'beeline' })).toEqual({ refused: true });
  });

  it('a beeline held on the shell has no effect: none is in effect, the aim acts as wide, and a session plays as without it', () => {
    // With no building the shell still stands after five hours; with those a swarm raises it would fall in them, and the hive fly on.
    const s = lined({ ...army(onChoronzon(), 8), buildings: NO_BUILDINGS });
    expect(beelineInEffect(s)).toBeNull();
    expect(aimInEffect(s)).toBe('wide');
    expect(aimReadout(s).value).toBe('wide');
    const bare: GameState = { ...s, orders: { ...s.orders, beeline: null } };
    expect(strikes(s)).toEqual(strikes(bare));
    const hours = (t: GameState): GameState => [0, 1, 2, 3, 4].reduce((u, h) => untimedSession(u, (1 + 61 * h) * MIN, (61 + 61 * h) * MIN), t);
    const a = hours(s);
    const b = hours(bare);
    expect(a.hive.trained.soldiers).toBeGreaterThan(0);
    expect(a).toEqual({ ...b, orders: { ...b.orders, beeline: s.orders.beeline } });
  });

  it('past the shell’s fall a beeline can be drawn again', () => {
    const s = onChoronzon();
    const last = lastCell('choronzon');
    const satariel = fallInto({ ...last, clock: s.clock, orders: s.orders }, MIN);
    expect(satariel.ladder.shell).toBe('satariel');
    expect(permits(satariel, { type: 'setBeeline', beeline: shortestBeeline(satariel, MARK) })).toBe(true);
  });
});
