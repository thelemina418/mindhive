import { describe, expect, it } from 'vitest';
import { aimInEffect, beelineInEffect, ordersReadout, permits, shortestBeeline, strikes, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { fallInto, MARK, onChoronzon } from './choronzon.test-helper';
import { untimedSession } from './climb.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;

/** `state` holding a beeline to `MARK` by hand, as no play on Choronzon can (a save written by hand): the shortest one on her ground. */
const lined = (state: GameState): GameState => ({ ...state, orders: { ...state.orders, aim: 'beeline', beeline: { cells: shortestBeeline(state, MARK)!, was: 'wide' } } });

describe('Choronzon scatters the beeline (spec 08, Choronzon and the supernal shells)', () => {
  it('arrives with none: the swarm into her clears it, and the aim goes back to what it was drawn over', () => {
    const s = onChoronzon();
    expect(s.ladder.shell).toBe('choronzon');
    expect(s.orders).toMatchObject({ aim: 'heart', beeline: null });
  });

  it('refuses drawing one, or choosing the aim beeline, on her', () => {
    const s = onChoronzon();
    expect(shortestBeeline(s, MARK)).not.toBeNull();
    expect(permits(s, { type: 'setBeeline', beeline: shortestBeeline(s, MARK) })).not.toBe(true);
    expect(permits(s, { type: 'setAim', aim: 'beeline' })).toEqual({ refused: true });
  });

  it('a beeline held on her has no effect: none is in effect, the aim acts as wide, and a session plays as without it', () => {
    const s = lined(acted(onChoronzon(), { type: 'place', kind: 'lodge', cell: '1,0', at: MIN }));
    expect(beelineInEffect(s)).toBeNull();
    expect(aimInEffect(s)).toBe('wide');
    expect(ordersReadout(s).aim.value).toBe('wide');
    const bare: GameState = { ...s, orders: { ...s.orders, beeline: null } };
    expect(strikes(s)).toEqual(strikes(bare));
    const hours = (t: GameState): GameState => [0, 1, 2, 3, 4].reduce((u, h) => untimedSession(u, (1 + 61 * h) * MIN, (61 + 61 * h) * MIN), t);
    const a = hours(s);
    const b = hours(bare);
    expect(Object.keys(a.buildings).length).toBeGreaterThan(0);
    expect(a).toEqual({ ...b, orders: { ...b.orders, beeline: s.orders.beeline } });
  });

  it('past her fall a beeline can be drawn again', () => {
    const s = onChoronzon();
    const last = lastCell('choronzon');
    const satariel = fallInto({ ...s, map: last.map, levels: last.levels }, MIN);
    expect(satariel.ladder.shell).toBe('satariel');
    expect(permits(satariel, { type: 'setBeeline', beeline: shortestBeeline(satariel, MARK) })).toBe(true);
  });
});
