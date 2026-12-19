/** What changed hands (ADR 0025, Won and lost): the change named under the map, and where the session's line places a tick. The ticks themselves are the engine's (`sessionTicks`). */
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
    expect(first.named).toBeNull();
    expect(happen(first, withCells(base, taken(plain)), 500)).toBe(first);
  });

  it('names nothing for plain ground changing hands', () => {
    const first = happen(null, base, 0);
    expect(happen(first, withCells(base, taken(plain)), 1000).named).toBeNull();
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
    // Lost again: named as lost.
    expect(happen(gone, base, 9000).named).toMatchObject({ won: false, text: `Lost a deposit ×${y}` });
  });

  it('names nothing for another shell’s ground, which stands already', () => {
    const first = happen(null, base, 0);
    expect(happen(first, initialState(3, 'propylaia'), 2000).named).toBeNull();
  });

  it('rules the line for placing a tick: the plan, the running time once past it, an untimed session to the next half hour', () => {
    expect(ruledSeconds(base)).toBe(1500);
    expect(ruledSeconds({ ...base, session: { ...base.session, trusted: 1800 } })).toBe(1800);
    const untimed: GameState = { ...base, session: { ...base.session, minutes: null, trusted: 2000 } };
    expect(ruledSeconds(untimed)).toBe(3600);
  });
});
