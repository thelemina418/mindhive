/** What changed hands (ADR 0025, Won and lost): the ticks on the session's line and the change named under the map. */
import { describe, expect, it } from 'vitest';
import { elitesOf, HEART, heartOf, initialState, shellOf, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { happen, NAMED_MS, nameOf, ruledSeconds } from './happenings';

const base = acted(initialState(3, 'lilith'), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: 25, at: 0 });

/** `s` with the cells given set by hand: ground changing hands, which no test's time plays. */
function withCells(s: GameState, cells: Record<string, Partial<Cell>>): GameState {
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...s.map, cells: all } };
}

const shell = shellOf(base);
const plain = Object.keys(base.map.cells).find((k) => base.map.cells[k]!.side === 'shell' && base.map.cells[k]!.yield === 1 && !elitesOf(shell)[k] && k !== heartOf(shell))!;
const deposit = Object.keys(base.map.cells).find((k) => base.map.cells[k]!.side === 'shell' && base.map.cells[k]!.yield > 1 && !elitesOf(shell)[k])!;
const elite = Object.keys(elitesOf(shell))[0]!;
const taken = (k: string): Record<string, Partial<Cell>> => ({ [k]: { side: 'hive', hold: D(100) } });

describe('happenings (ADR 0025, Won and lost)', () => {
  it('drops nothing for what stood at the first frame, and keeps its answer while nothing changes', () => {
    const first = happen(null, withCells(base, taken(plain)), 0);
    expect(first.ticks).toEqual([]);
    expect(first.named).toBeNull();
    expect(happen(first, withCells(base, taken(plain)), 500)).toBe(first);
  });

  it('drops a tick for a cell won and one for a cell lost, each where the session’s run then stood', () => {
    const first = happen(null, base, 0);
    const running: GameState = { ...base, session: { ...base.session, trusted: 300 } };
    const won = happen(first, withCells(running, taken(plain)), 1000);
    expect(won.ticks.map((t) => [t.won, t.at])).toEqual([[true, 300]]);
    const later: GameState = { ...base, session: { ...base.session, trusted: 900 } };
    const lost = happen(won, later, 2000);
    expect(lost.ticks.map((t) => [t.won, t.at])).toEqual([
      [true, 300],
      [false, 900],
    ]);
    // Plain ground names nothing.
    expect(lost.named).toBeNull();
  });

  it('names a deposit, an elite or a heart taken or lost, for about four seconds', () => {
    const y = base.map.cells[deposit]!.yield;
    expect(nameOf(base, deposit)).toBe(`a deposit ×${y}`);
    expect(nameOf(base, elite)).toContain(`a ${elitesOf(shell)[elite]} elite`);
    expect(nameOf(base, heartOf(shell))).toBe('Lilith’s heart');
    expect(nameOf(base, HEART)).toBe('the Heart');
    expect(nameOf(base, plain)).toBeNull();
    const first = happen(null, base, 0);
    const took = happen(first, withCells(base, taken(deposit)), 1000);
    expect(took.named).toMatchObject({ won: true, text: `Took a deposit ×${y}`, since: 1000 });
    // Still named just short of four seconds on, and gone at four.
    expect(happen(took, withCells(base, taken(deposit)), 1000 + NAMED_MS - 1).named).not.toBeNull();
    const gone = happen(took, withCells(base, taken(deposit)), 1000 + NAMED_MS);
    expect(gone.named).toBeNull();
    expect(gone.ticks).toHaveLength(1);
    // Lost again: named as lost.
    expect(happen(gone, base, 9000).named).toMatchObject({ won: false, text: `Lost a deposit ×${y}` });
  });

  it('starts the ticks again with a new session, and on another shell’s ground', () => {
    const first = happen(null, base, 0);
    const won = happen(first, withCells(base, taken(plain)), 1000);
    expect(won.ticks).toHaveLength(1);
    const ended = acted(withCells(base, taken(plain)), { type: 'endFocus', at: 0 });
    expect(happen(won, ended, 2000).ticks).toEqual([]);
    expect(happen(won, initialState(3, 'propylaia'), 2000).ticks).toEqual([]);
  });

  it('rules the line for placing a tick: the plan, the running time once past it, an untimed session to the next half hour', () => {
    expect(ruledSeconds(base)).toBe(1500);
    expect(ruledSeconds({ ...base, session: { ...base.session, trusted: 1800 } })).toBe(1800);
    const untimed: GameState = { ...base, session: { ...base.session, minutes: null, trusted: 2000 } };
    expect(ruledSeconds(untimed)).toBe(3600);
  });
});
