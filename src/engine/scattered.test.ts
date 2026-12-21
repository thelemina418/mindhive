import { describe, expect, it } from 'vitest';
import { aimInEffect, distance, ordersReadout, permits, rallyInEffect, shellById, strikeOrder, strikes, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { fallInto, MARK, onChoronzon } from './choronzon.test-helper';
import { untimedSession } from './climb.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;

describe('Choronzon scatters the rally marker (spec 08, Choronzon and the supernal shells)', () => {
  it('carries the marker into her attempt in the orders, but none is in effect', () => {
    const s = onChoronzon();
    expect(s.ladder.shell).toBe('choronzon');
    expect(s.orders.rally).toBe(MARK);
    expect(rallyInEffect(s)).toBeNull();
  });

  it('refuses setting, moving or clearing the marker while the shell is Choronzon', () => {
    const s = onChoronzon();
    expect(permits(s, { type: 'setRally', rally: MARK })).not.toBe(true);
    expect(permits(s, { type: 'setRally', rally: null })).not.toBe(true);
  });

  it('plays a session with the carried marker exactly as without it: the strike and the sites raised unchanged', () => {
    // A lodge standing on 1,0 on her first point: it changes nothing with the marker.
    const marked = acted(onChoronzon(), { type: 'place', kind: 'lodge', cell: '1,0', at: MIN });
    const unmarked: GameState = { ...marked, orders: { ...marked.orders, rally: null } };
    expect(strikes(marked)).toEqual(strikes(unmarked));
    const hours = (s: GameState): GameState => [0, 1, 2, 3, 4].reduce((t, h) => untimedSession(t, (1 + 61 * h) * MIN, (61 + 61 * h) * MIN), s);
    const a = hours(marked);
    const b = hours(unmarked);
    expect(Object.keys(a.buildings).length).toBeGreaterThan(0);
    expect(a).toEqual({ ...b, orders: { ...b.orders, rally: MARK } });
  });

  it('an aim of rally acts as wide on her, rally cannot be chosen, and the orders keep the aim as written (ADR 0025)', () => {
    const s = onChoronzon();
    expect(s.orders.aim).toBe('rally');
    expect(aimInEffect(s)).toBe('wide');
    expect(ordersReadout(s).aim.value).toBe('wide');
    expect(strikes(s)).toEqual(strikes({ ...s, orders: { ...s.orders, aim: 'wide' } }));
    const heart = acted(s, { type: 'setAim', aim: 'heart', at: MIN });
    expect(permits(heart, { type: 'setAim', aim: 'rally' })).toEqual({ refused: true });
  });

  it('keeps the marker in the orders past her fall, and it acts again on the next shell', () => {
    const s = onChoronzon();
    const last = lastCell('choronzon');
    const satariel = fallInto({ ...s, map: last.map, levels: last.levels }, MIN);
    expect(satariel.ladder.shell).toBe('satariel');
    expect(satariel.orders.rally).toBe(MARK);
    expect(rallyInEffect(satariel)).toBe(MARK);
    expect(permits(satariel, { type: 'setRally', rally: null })).toBe(true);
    const shell = shellById('satariel');
    const order = strikeOrder(shell, satariel.map.cells, { aim: 'rally', rally: rallyInEffect(satariel) });
    expect(distance(shell, order[0]!, MARK)).toBe(Math.min(...order.map((k) => distance(shell, k, MARK))));
    expect(aimInEffect(satariel)).toBe('rally');
  });
});
