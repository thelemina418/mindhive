import { describe, expect, it } from 'vitest';
import { heartOf, ordersReadout, permits, rallyInEffect, shellById, strikes, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { fallInto, MARK, onChoronzon } from './choronzon.test-helper';
import { untimedSession } from './climb.test-helper';
import { D } from './num';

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
    expect(permits(s, { type: 'setRally', rally: '1,0' })).not.toBe(true);
    expect(permits(s, { type: 'setRally', rally: null })).not.toBe(true);
  });

  it('plays a session with the carried marker exactly as without it: the strike and the sites raised unchanged', () => {
    const marked = acted(onChoronzon(), { type: 'place', kind: 'comb', cell: '1,0', at: MIN }, { type: 'place', kind: 'comb', cell: '0,1', at: MIN });
    const unmarked: GameState = { ...marked, orders: { ...marked.orders, rally: null } };
    expect(strikes(marked)).toEqual(strikes(unmarked));
    // Five hour-long sessions: enough honey for the first comb to deploy (#308: about 1 750 an hour, a comb 7 540).
    const hours = (s: GameState): GameState => [0, 1, 2, 3, 4].reduce((t, h) => untimedSession(t, (1 + 61 * h) * MIN, (61 + 61 * h) * MIN), s);
    const a = hours(marked);
    const b = hours(unmarked);
    expect(Object.keys(a.buildings).length).toBeGreaterThan(0);
    expect(a).toEqual({ ...b, orders: { ...b.orders, rally: MARK } });
  });

  it('reads the orders’ readout as scattered', () => {
    const r = ordersReadout(onChoronzon()).rally;
    expect([r.name, r.value, r.effect].filter((x) => x !== null).join(' · ')).toBe('Rally · scattered by Choronzon');
  });

  it('keeps the marker in the orders past her fall, and it acts again on the next shell', () => {
    const s = onChoronzon();
    const heart = heartOf(shellById('choronzon'));
    const cells = Object.fromEntries(Object.entries(s.map.cells).map(([key, cell]) => [key, key === heart ? { ...cell, hold: D(1) } : { ...cell, side: 'hive' as const, yield: 1 as const }]));
    const satariel = fallInto({ ...s, map: { ...s.map, cells } }, MIN);
    expect(satariel.ladder.shell).toBe('satariel');
    expect(satariel.orders.rally).toBe(MARK);
    expect(rallyInEffect(satariel)).toBe(MARK);
    expect(permits(satariel, { type: 'setRally', rally: null })).toBe(true);
    const unmarked: GameState = { ...satariel, orders: { ...satariel.orders, rally: null } };
    expect(strikes(satariel)).not.toEqual(strikes(unmarked));
  });
});
