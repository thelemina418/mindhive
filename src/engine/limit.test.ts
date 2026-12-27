/** The limit on unrest (spec 09, #563, #580): the two arms leave alone every cell whose taking raises the shell's unrest past it, at the thorns or at a number. */
import { describe, expect, it } from 'vitest';
import { advance, apply, atLimit, distance, heartOf, initialState, permits, shellOf, strikePlanOf, swarm, unrest, unrestAfter, unstall, type GameState } from './engine';
import { D } from './num';
import { acted } from './cadence.test-helper';
import { alsoHeld, trained } from './ground.test-helper';

/** Lilith, three steps nearer its heart than the start, with arms that take whatever they are sent to at once, and no surge to come. */
const strong = (): GameState => {
  const start = initialState(5, 'lilith');
  const near = Object.keys(start.map.cells).find((k) => start.map.cells[k]!.side === 'shell' && distance(shellOf(start), k, heartOf(shellOf(start))) === 13)!;
  const s = trained(alsoHeld(start, near), { soldiers: 40, melissae: 8 });
  return { ...s, queen: { ...s.queen, Mars: 8, Moon: 8 }, husks: { ...s.husks, next: 1e9 } };
};
const halted = (s: GameState): GameState => acted(s, { type: 'setLimit', limit: 'thorns', at: 0 });
const nearest = (s: GameState): number => {
  const shell = shellOf(s);
  return Math.min(...Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive').map((k) => distance(shell, k, heartOf(shell))));
};

describe('stopping at the thorns (#563)', () => {
  it('takes all it can reach without raising unrest, then waits; without it the hive goes on', () => {
    const s = strong();
    const at = advance(halted(s), 300, 'focus');
    expect(at.hive.cellsTaken).toBeGreaterThan(0);
    expect([unrest(at), nearest(at)]).toEqual([unrest(s), nearest(s)]);
    expect(atLimit(at)).toBe(true);
    // Nobody is sent past them, and nothing would move the front.
    const plan = strikePlanOf(at);
    expect(plan.front.every((c) => c.barred && c.strike + c.magic === 0)).toBe(true);
    expect([plan.lead, plan.waiting, unstall(at)]).toEqual([null, 40, null]);
    const past = advance(s, 300, 'focus');
    expect(unrest(past)).toBeGreaterThan(unrest(s));
    // Let go, the hive crosses them.
    const on = advance(acted(at, { type: 'setLimit', limit: null, at: 0 }), 60, 'focus');
    expect(unrest(on)).toBeGreaterThan(unrest(at));
  });

  it('bars just the cells whose taking raises unrest, one worn open before among them', () => {
    const s = halted(strong());
    for (const c of strikePlanOf(s).front) expect(c.barred, c.key).toBe((unrestAfter(s, c.key)?.unrest ?? 0) > unrest(s));
    const barred = strikePlanOf(s).front.find((c) => c.barred)!.key;
    const open = { ...s, map: { ...s.map, cells: { ...s.map.cells, [barred]: { ...s.map.cells[barred]!, hold: D(0) } } } };
    expect(advance(open, 5, 'focus').map.cells[barred]!.side).toBe('shell');
  });

  it('still takes the shell’s heart from beside it', () => {
    const s = strong();
    const shell = shellOf(s);
    const beside = Object.keys(s.map.cells).find((k) => distance(shell, k, heartOf(shell)) === 1)!;
    expect(advance(halted(alsoHeld(s, beside)), 60, 'focus').ladder.defeats.map((d) => d.shell)).toContain('lilith');
  });

  it('is given in tending on a shell that sends surges, and cleared by a swarm', () => {
    expect(permits(initialState(5), { type: 'setLimit', limit: 'thorns' })).not.toBe(true);
    const s = halted(strong());
    expect(s.orders.limit).toBe('thorns');
    expect(apply(s, { type: 'setLimit', limit: 'thorns', at: 0 })).toBe(s);
    expect(permits(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 }), { type: 'setLimit', limit: null })).toEqual({ waits: 'focus' });
    const won = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia' as const, vows: {}, credited: 0 }] } };
    expect(swarm({ ...won, mark: 'lilith' }).orders.limit).toBeNull();
  });
});

describe('a limit on unrest in numbers (#580)', () => {
  const upTo = (s: GameState, limit: number): GameState => acted(s, { type: 'setLimit', limit, at: 0 });

  it('takes what raises unrest up to it, and nothing past it', () => {
    const s = strong();
    const most = unrest(s) + 2;
    const at = advance(upTo(s, most), 900, 'focus');
    expect(unrest(at)).toBe(most);
    expect(atLimit(at)).toBe(true);
    for (const c of strikePlanOf(at).front) expect(unrestAfter(at, c.key)?.unrest ?? 0, c.key).toBeGreaterThan(most);
    // Raised by one, the hive goes on by one.
    expect(unrest(advance(upTo(at, most + 1), 900, 'focus'))).toBe(most + 1);
  });

  it('holds where it is when unrest is already past it', () => {
    const s = strong();
    const at = advance(upTo(s, unrest(s) - 1), 300, 'focus');
    expect(at.hive.cellsTaken).toBeGreaterThan(0);
    expect(unrest(at)).toBe(unrest(s));
  });

  it('is a whole number from 0, or the thorns, or none', () => {
    const s = strong();
    for (const limit of [-1, 1.5, NaN, Infinity]) expect(permits(s, { type: 'setLimit', limit }), String(limit)).not.toBe(true);
    for (const limit of [0, 9, 'thorns'] as const) expect(permits(s, { type: 'setLimit', limit }), String(limit)).toBe(true);
    expect(permits(s, { type: 'setLimit', limit: null })).not.toBe(true);
  });
});
