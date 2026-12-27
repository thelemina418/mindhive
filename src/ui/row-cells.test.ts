import { describe, expect, it } from 'vitest';
import { unrestReadout, buildersNow, front, frontWalls, HEART, hiveFront, layingNow, posts, AIMS, beelineInEffect, PRIORITIES, shellOf, strikeOrder, strikes, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { cellsOf, FIRST, rowsOn } from './pointing';
import { busy, ROWS } from './pointing.test-helper';

/**
 * Which cells each row of the tending panel acts on (#369; `DESIGN.md`,
 * the hive screen): each read from the rule the engine plays by.
 */
describe('the cells a row of the panel acts on (#369)', () => {
  const s = busy(true);
  const surgeTargets = (state: GameState) => frontWalls(state).filter((w) => w.next).map((w) => w.key).sort();
  const order = (state: GameState, aim = state.orders.aim) => strikeOrder(shellOf(state), state.map.cells, { aim, beeline: beelineInEffect(state)?.cells ?? null, levels: state.levels });

  it('Soldiers: the cells of the shell’s struck now', () => {
    expect(cellsOf(s, 'soldiers')).toEqual(Object.keys(strikes(s)).sort());
    expect(cellsOf(s, 'soldiers').length).toBeGreaterThan(0);
    expect(cellsOf(s, 'soldiers').every((key) => s.map.cells[key]!.side === 'shell')).toBe(true);
  });

  it('Workers: where they stand, those crowding with them', () => {
    const standing = Object.entries(posts(s))
      .filter(([, p]) => Math.floor(p.workers) > 0)
      .map(([key]) => key)
      .sort();
    expect(cellsOf(s, 'workers')).toEqual(standing);
    expect(standing).toContain('0,0');
  });

  it('Nurses: the Heart, where they stand', () => {
    expect(cellsOf(s, 'nurses')).toEqual([HEART]);
  });

  it('Builders: the cells being built up', () => {
    expect(cellsOf(s, 'builders')).toEqual([...new Set(buildersNow(s).map((b) => b.key))].sort());
    expect(cellsOf(s, 'builders').length).toBeGreaterThan(0);
  });

  it('Priority: the cells being built up, and each word those it would have built up', () => {
    expect(cellsOf(s, 'priority')).toEqual(cellsOf(s, 'builders'));
    for (const priority of PRIORITIES) expect(cellsOf(s, `priority:${priority}`)).toEqual([...new Set(buildersNow({ ...s, orders: { ...s.orders, priority } }).map((b) => b.key))].sort());
    // The Heart is not of the front.
    expect(cellsOf(s, 'priority:heart')).not.toEqual(cellsOf(s, 'priority:front'));
  });

  it('a building: the Heart, whose it is, and none before its first level', () => {
    expect(cellsOf(s, 'building:nursery')).toEqual([HEART]);
    expect(cellsOf(s, 'building:armoury')).toEqual([HEART]);
    expect(cellsOf(s, 'building:heart')).toEqual([HEART]);
    expect(cellsOf(crafted({}), 'building:lodge')).toEqual([]);
  });

  it('Aim: the cells it ranks first, and each word the cells it would', () => {
    const plain = busy();
    expect(cellsOf(plain, 'aim')).toEqual(order(plain).slice(0, FIRST).sort());
    for (const aim of AIMS) expect(cellsOf(plain, `aim:${aim}`)).toEqual(order(plain, aim).slice(0, FIRST).sort());
    // The words differ: the one nearest the shell's heart is not the widest strike's first.
    expect(cellsOf(plain, 'aim:heart')).not.toEqual(cellsOf(plain, 'aim:wide'));
    // The beeline's next cell is in it.
    expect(cellsOf(s, 'aim')).toEqual(order(s).slice(0, FIRST).sort());
    expect(cellsOf(s, 'aim')).toContain(front(s)[1]);
  });

  it('Chandlers: the cells of the front they lay wax on, and Unrest: those the next surge would strike, none where no surges come', () => {
    expect(cellsOf(s, 'chandlers')).toEqual(layingNow(s).map((l) => l.key).sort());
    expect(cellsOf(s, 'chandlers').every((key) => hiveFront(s).includes(key))).toBe(true);
    expect(cellsOf(s, 'unrest')).toEqual(surgeTargets(s));
    expect(cellsOf(s, 'unrest').length).toBe(unrestReadout(s)!.size);
    for (const row of ['chandlers', 'unrest'] as const) expect(cellsOf(crafted({}, 60, 'propylaia'), row)).toEqual([]);
  });

  it('every row here acts on some cell, each a cell of the map, once', () => {
    for (const row of ROWS) {
      const cells = cellsOf(s, row);
      expect(cells.length, row).toBeGreaterThan(0);
      expect(new Set(cells).size, row).toBe(cells.length);
      expect(cells.every((key) => s.map.cells[key] !== undefined), row).toBe(true);
    }
  });
});

describe('the rows that act on a cell (#369)', () => {
  const s = busy(true);

  it('are those whose cells hold it, in the panel’s order', () => {
    expect(rowsOn(s, HEART)).toEqual(['building:heart', 'workers', 'building:nursery', 'nurses', 'building:lodge', 'builders', 'building:armoury', 'building:chandlery', 'priority']);
    expect(rowsOn(s, front(s)[1]!)).toEqual(expect.arrayContaining(['aim']));
    for (const row of ROWS) for (const key of cellsOf(s, row)) expect(rowsOn(s, key), `${row} on ${key}`).toContain(row);
  });

  it('are none for a cell nothing acts on, or one off the map', () => {
    const quiet = Object.keys(s.map.cells).find((key) => ROWS.every((row) => !cellsOf(s, row).includes(key)))!;
    expect(rowsOn(s, quiet)).toEqual([]);
    expect(rowsOn(s, '99,99')).toEqual([]);
  });

  it('leave an aim’s words out: a word is pointed at, the row is what acts', () => {
    expect(rowsOn(acted(s, { type: 'setAim', aim: 'heart', at: 0 }), cellsOf(s, 'aim:heart')[0]!).some((row) => row.startsWith('aim:'))).toBe(false);
  });
});
