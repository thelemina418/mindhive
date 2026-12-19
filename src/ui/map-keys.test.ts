import { describe, expect, it } from 'vitest';
import { mapCells, shellById } from '../engine/engine';
import { isArrow, step } from './mapKeys';
import { centre } from './geometry';

/** The map walked by the arrow keys (#369): along a row, and up or down without drifting. */
describe('an arrow’s step on the map (#369)', () => {
  const places = mapCells(shellById('propylaia'));
  const at = (key: string) => centre(places.find((p) => p.key === key)!);

  it('goes along the row to the next cell, and nowhere at the map’s edge', () => {
    const right = step(places, '0,0', 'ArrowRight', null)!;
    expect(at(right).y).toBeCloseTo(at('0,0').y);
    expect(at(right).x).toBeGreaterThan(at('0,0').x);
    expect(step(places, right, 'ArrowLeft', null)).toBe('0,0');
    const row = places.filter((p) => Math.abs(centre(p).y - at('0,0').y) < 0.01).sort((a, b) => centre(a).x - centre(b).x);
    expect(step(places, row[0]!.key, 'ArrowLeft', null)).toBeNull();
    expect(step(places, row[row.length - 1]!.key, 'ArrowRight', null)).toBeNull();
  });

  it('goes up and down a row at a time, to the cell nearest', () => {
    const up = step(places, '1,0', 'ArrowUp', null)!;
    expect(at(up).y).toBeLessThan(at('1,0').y);
    expect(Math.abs(at(up).x - at('1,0').x)).toBeLessThan(10);
    const down = step(places, '1,0', 'ArrowDown', null)!;
    expect(at(down).y).toBeGreaterThan(at('1,0').y);
  });

  it('keeps to the column a walk began in, so two steps up and two down come back', () => {
    const column = at('1,0').x;
    const one = step(places, '1,0', 'ArrowUp', column);
    const two = one === null ? null : step(places, one, 'ArrowUp', column);
    if (one === null || two === null) throw new Error('Propylaia has two rows over 1,0');
    // Two rows up a hexagonal grid is straight above.
    expect(at(two).x).toBeCloseTo(column);
    expect(step(places, step(places, two, 'ArrowDown', column)!, 'ArrowDown', column)).toBe('1,0');
  });

  it('knows the arrows from every other key', () => {
    expect(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].every(isArrow)).toBe(true);
    expect(isArrow('Enter')).toBe(false);
  });
});
