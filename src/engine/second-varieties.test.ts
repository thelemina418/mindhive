import { describe, expect, it } from 'vitest';
import { apply, availableVarieties, initialState, keyOf, placedCount, planetAllowance, remaining, type Action, type GameState, type Hex, type Variety } from './engine';

const HOUR = 3600;

/** ☿ unsealed with `hours` of credited ☿ time, after `swarms` swarms, edited onto a fresh state. */
function mercury(hours: number, swarms: number): GameState {
  const s = initialState();
  return { ...s, swarms, unsealed: ['Mercury'], planetTime: { Mercury: hours * HOUR } };
}

/** `s` with `cells` opened as well, reached by editing only the cell map. */
function opened(s: GameState, ...cells: Hex[]): GameState {
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return { ...s, hive: { ...s.hive, maxRadius: 4, cells: { ...s.hive.cells, ...extra } } };
}

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('second varieties', () => {
  it('are available only in Albedo, at planet level 3 or above', () => {
    expect(availableVarieties(mercury(3, 0), 'Mercury')).toEqual(['Hermes']);
    expect(availableVarieties(mercury(1.5, 1), 'Mercury')).toEqual(['Hermes']);
    expect(availableVarieties(mercury(3, 1), 'Mercury')).toEqual(['Hermes', 'Thoth']);
  });

  it('leave the planet allowance unchanged: the level grants its +1 as well', () => {
    // Unsealing grants 1, and level 3 grants 3 more, in either arc.
    expect(planetAllowance(mercury(3, 0), 'Mercury')).toBe(4);
    expect(planetAllowance(mercury(3, 1), 'Mercury')).toBe(4);
  });

  it('offer nothing for a planet with no allowance', () => {
    expect(availableVarieties(initialState(), 'Mercury')).toEqual([]);
  });

  it('draw from the planet allowance they share with the first variety', () => {
    // ☿ allowance 1 + level 3 = 4: two Hermes and two Thoth fill it, and a fifth of either is refused.
    const cells: Hex[] = [{ q: 1, r: 0 }, { q: 2, r: 0 }, { q: 1, r: -1 }, { q: 0, r: 1 }, { q: -1, r: 0 }];
    const s = run(opened(mercury(3, 1), ...cells), place('Hermes', cells[0]!), place('Thoth', cells[1]!), place('Thoth', cells[2]!), place('Hermes', cells[3]!));
    expect(placedCount(s.hive, 'Mercury')).toBe(4);
    expect(remaining(s, 'Mercury')).toBe(0);
    expect(run(s, place('Thoth', cells[4]!))).toBe(s);
    expect(run(s, place('Hermes', cells[4]!))).toBe(s);
  });

  it('cannot be placed before they are available', () => {
    const s = opened(mercury(3, 0));
    expect(run(s, place('Thoth', { q: 1, r: 0 })).hive).toBe(s.hive);
  });
});
