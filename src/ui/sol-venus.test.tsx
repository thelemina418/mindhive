import { describe, expect, it } from 'vitest';
import { inspect } from './Inspector';
import { levelThreshold, apply, cellsWithin, HEART, hiveRates, initialState, keyOf, type CellState, type GameState, type Hex } from '../engine/engine';
import { D as num } from '../engine/num';

const HOUR = 3600;

/** ☉ and ♀ at level 3 in Albedo, ♀ unsealed, every cell within radius 4 open but the Heart. */
function albedo(): GameState {
  const s = initialState();
  const cells = Object.fromEntries(cellsWithin(4).map((c) => [keyOf(c), keyOf(c) === keyOf(HEART) ? { kind: 'heart' } : { kind: 'open' }])) as Record<string, CellState>;
  return { ...s, swarms: 1, unsealed: ['Venus'], planetTime: { Sun: levelThreshold(3, 'Sun') * HOUR, Venus: 3 * HOUR }, hive: { ...s.hive, maxRadius: 4, cells } };
}

describe('the Inspector on Helios', () => {
  it('names it and gives its one effect line', () => {
    const at: Hex = { q: 3, r: 0 };
    const s = apply(albedo(), { type: 'place', variety: 'Helios', cell: at, at: 0 });
    expect(inspect(at, s, hiveRates(s)).slice(0, 2)).toEqual(['☉ Helios · Sulphur · source', 'Shines straight across empty cells to the next glyph or the Heart']);
  });
});

describe('the Inspector on Ishtar', () => {
  it('names it, gives its one effect line, and shows it diverting from two cells away', () => {
    const [I, S, T]: [Hex, Hex, Hex] = [{ q: 1, r: 0 }, { q: 1, r: 1 }, { q: 3, r: 0 }];
    const base = albedo();
    const qliphah: CellState = { kind: 'sealed', sanctum: null, resistance: num(1000), lock: null };
    const targeted = { ...base, hive: { ...base.hive, cells: { ...base.hive.cells, [keyOf(T)]: qliphah }, target: T } };
    const s = [
      { type: 'place', variety: 'Sol', cell: S, at: 0 } as const,
      { type: 'place', variety: 'Ishtar', cell: I, at: 0 } as const,
    ].reduce(apply, targeted);
    const lines = inspect(I, s, hiveRates(s));
    expect(lines.slice(0, 2)).toEqual(['♀ Ishtar · Mercury · tints 🜄', 'Diverts into a target up to 2 cells away']);
    expect(lines).toContain('Diverting 0.50 qi/s');
  });
});
