/** The order to stop at the thorns (spec 09, #563): the two arms leave alone every cell whose taking raises the shell's unrest. */
import { describe, expect, it } from 'vitest';
import { advance, apply, atThorns, distance, heartOf, initialState, permits, shellOf, strikePlanOf, swarm, unrest, unrestAfter, unstall, type GameState } from './engine';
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
const halted = (s: GameState): GameState => acted(s, { type: 'setHalt', on: true, at: 0 });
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
    expect(atThorns(at)).toBe(true);
    // Nobody is sent past them, and nothing would move the front.
    const plan = strikePlanOf(at);
    expect(plan.front.every((c) => c.barred && c.strike + c.magic === 0)).toBe(true);
    expect([plan.lead, plan.waiting, unstall(at)]).toEqual([null, 40, null]);
    const past = advance(s, 300, 'focus');
    expect(unrest(past)).toBeGreaterThan(unrest(s));
    // Let go, the hive crosses them.
    const on = advance(acted(at, { type: 'setHalt', on: false, at: 0 }), 60, 'focus');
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
    expect(permits(initialState(5), { type: 'setHalt', on: true })).not.toBe(true);
    const s = halted(strong());
    expect(s.orders.halt).toBe(true);
    expect(apply(s, { type: 'setHalt', on: true, at: 0 })).toBe(s);
    expect(permits(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 }), { type: 'setHalt', on: false })).toEqual({ waits: 'focus' });
    const won = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia' as const, vows: {}, credited: 0 }] } };
    expect(swarm({ ...won, mark: 'lilith' }).orders.halt).toBe(false);
  });
});
