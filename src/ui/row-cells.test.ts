import { describe, expect, it } from 'vitest';
import { buildersNow, championPostNow, front, hiveFront, posts, PUSHES, rallyInEffect, shellOf, strikeOrder, strikes, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { cellsOf, FIRST, rowsOn } from './pointing';
import { busy, ROWS } from './pointing.test-helper';

/**
 * Which cells each row of the tending panel acts on (#369; dance-floor.md,
 * The hive screen): each read from the rule the engine plays by.
 */
describe('the cells a row of the panel acts on (#369)', () => {
  const s = busy(true);
  const order = (state: GameState, push = state.orders.push) => strikeOrder(shellOf(state), state.map.cells, { push, rally: rallyInEffect(state), levels: state.levels });

  it('Soldiers: the cells of hers struck now', () => {
    expect(cellsOf(s, 'soldiers')).toEqual(Object.keys(strikes(s)).sort());
    expect(cellsOf(s, 'soldiers').length).toBeGreaterThan(0);
    expect(cellsOf(s, 'soldiers').every((key) => s.map.cells[key]!.side === 'shell')).toBe(true);
  });

  it('Workers: where they stand, the Heart with those waiting', () => {
    const standing = Object.entries(posts(s))
      .filter(([, p]) => Math.floor(p.workers + p.layers + p.waiting) > 0)
      .map(([key]) => key)
      .sort();
    expect(cellsOf(s, 'workers')).toEqual(standing);
    expect(standing).toContain('0,0');
  });

  it('Nurses: their nurseries, and not a nursery’s site', () => {
    expect(cellsOf(s, 'nurses')).toEqual(['1,0']);
  });

  it('Builders: the cells being built up', () => {
    expect(cellsOf(s, 'builders')).toEqual([...new Set(buildersNow(s).map((b) => b.key))].sort());
    expect(cellsOf(s, 'builders').length).toBeGreaterThan(0);
  });

  it('a building kind: where it stands, and its sites', () => {
    expect(cellsOf(s, 'kind:nursery')).toEqual(['1,0', '9,0']);
    expect(cellsOf(s, 'kind:armoury')).toEqual(['0,1']);
    expect(cellsOf(s, 'kind:lodge')).toEqual([]);
  });

  it('a building in the build-up order: its own cell', () => {
    expect(cellsOf(s, 'level:1,0')).toEqual(['1,0']);
    // A site is no building yet, and a cell with none has no row.
    expect(cellsOf(s, 'level:9,0')).toEqual([]);
  });

  it('Push: the cells it ranks first, and each word the cells it would', () => {
    const plain = busy();
    expect(cellsOf(plain, 'push')).toEqual(order(plain).slice(0, FIRST).sort());
    for (const push of PUSHES) expect(cellsOf(plain, `push:${push}`)).toEqual(order(plain, push).slice(0, FIRST).sort());
    // The words differ: the one nearest her heart is not the widest strike's first.
    expect(cellsOf(plain, 'push:heart')).not.toEqual(cellsOf(plain, 'push:wide'));
    // The rally marker's pull is in it.
    expect(cellsOf(s, 'push')).toEqual(order(s).slice(0, FIRST).sort());
    expect(cellsOf(s, 'push')).toContain(front(s)[1]);
  });

  it('the rally row: the marker, and nothing with none set', () => {
    expect(cellsOf(s, 'rally')).toEqual([front(s)[1]]);
    expect(cellsOf(busy(), 'rally')).toEqual([]);
  });

  it('the walls to keep: the hive’s cells of the front, on a shell that sends husks', () => {
    expect(cellsOf(s, 'keep')).toEqual(hiveFront(s));
    expect(cellsOf(s, 'keep').length).toBeGreaterThan(0);
    expect(cellsOf(crafted({}, 60, 'propylaia'), 'keep')).toEqual([]);
  });

  it('Champions: where they stand, and nowhere with none', () => {
    expect(cellsOf(s, 'champions')).toEqual([championPostNow(s)]);
    expect(cellsOf({ ...s, hive: { ...s.hive, champions: 0 } }, 'champions')).toEqual([]);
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
    // The champions stand on the nursery's cell here.
    expect(championPostNow(s)).toBe('1,0');
    expect(rowsOn(s, '1,0')).toEqual(['nurses', 'champions', 'keep', 'kind:nursery', 'level:1,0']);
    expect(rowsOn(s, '9,0')).toEqual(['kind:nursery']);
    expect(rowsOn(s, front(s)[1]!)).toEqual(expect.arrayContaining(['push', 'rally']));
    for (const row of ROWS) for (const key of cellsOf(s, row)) expect(rowsOn(s, key), `${row} on ${key}`).toContain(row);
  });

  it('are none for a cell nothing acts on, or one off the map', () => {
    const quiet = Object.keys(s.map.cells).find((key) => ROWS.every((row) => !cellsOf(s, row).includes(key)))!;
    expect(rowsOn(s, quiet)).toEqual([]);
    expect(rowsOn(s, '99,99')).toEqual([]);
  });

  it('leave a push’s words out: a word is pointed at, the row is what acts', () => {
    expect(rowsOn(acted(s, { type: 'setPush', push: 'heart', at: 0 }), cellsOf(s, 'push:heart')[0]!).some((row) => row.startsWith('push:'))).toBe(false);
  });
});
