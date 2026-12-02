import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected, type Picked } from './App';
import { inspect } from './Inspector';
import { entryFor } from './Grimoire';
import { findAll } from './vnode.test-helper';
import { apply, hiveRates, initialState, levelThreshold, type Action, type GameState, type Hex, type Planet } from '../engine/engine';

const HOUR = 3600;
const A: Hex = { q: 1, r: 0 };
const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/** Every planet unsealed with ♂ at level 7, the Abyss crossed (Rubedo) unless `crossed` is false. */
const rubedo = (crossed = true): GameState => ({ ...initialState(), swarms: 3, unsealed: ALL, abyssCrossed: crossed, planetTime: { Mars: levelThreshold(7, 'Mars') * HOUR } });

/** The planet row's ♂ entries in one render of the App in tending, ♂ expanded to its varieties. */
function marsRows(state: GameState): string[] {
  const tree = App({ state: signal(state), dispatch: (_a: Action) => {}, now: () => 0, picked: signal(null), drag: signal<Picked | null>(null), inspected: signal<Inspected | null>('Mars'), begin: signal(null) });
  return findAll(tree, (n) => n.type === 'button')
    .map((n) => String(n.props['aria-label'] ?? n.props.children))
    .filter((b) => b.startsWith('♂'));
}

describe('♂’s Rubedo varieties in the UI', () => {
  it('offers Enyalios and Madim from the planet row in Rubedo, sharing ♂’s allowance', () => {
    const rows = marsRows(rubedo());
    expect(rows.slice(1)).toEqual(['♂ Ares', '♂ Enyalios', '♂ Madim']);
    expect(rows[0]).toMatch(/^♂ Mars · \d+ left$/);
    expect(marsRows(rubedo(false))).toEqual([rows[0]]);
  });

  it('gives each one Inspector line that fits', () => {
    const lines = (variety: 'Enyalios' | 'Madim') => {
      const s = apply(rubedo(), { type: 'place', variety, cell: A, at: 0 });
      return inspect(A, s, hiveRates(s));
    };
    expect(lines('Enyalios').slice(0, 2)).toEqual(['♂ Enyalios · Mercury · tints 🜂', 'Diverts down any straight line of empty cells']);
    expect(lines('Madim').slice(0, 2)).toEqual(['♂ Madim · Sulphur · tints 🜂 · source', 'Emits 0.5 qi/s per qliphah beside it']);
    for (const v of ['Enyalios', 'Madim'] as const) {
      const effect = lines(v)[1]!;
      expect(effect.length).toBeLessThanOrEqual(48);
      expect(effect).not.toMatch(/[.!]$/);
      expect(lines(v).length).toBeLessThanOrEqual(5);
    }
  });

  it('has a Grimoire entry for each', () => {
    expect(entryFor('Enyalios').title).toBe('♂ Enyalios');
    expect(entryFor('Madim').title).toBe('♂ Madim');
    expect(entryFor('Madim').body).toContain('0.5 raw qi/s');
  });
});
