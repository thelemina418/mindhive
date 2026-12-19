import { describe, expect, it } from 'vitest';
import { affects, attackers, BUILDING_KINDS, front, hiveFront, mapCells, neighbours, posts, related, shellOf, strikes, type Buildings, type BuildingKind, type GameState } from './engine';
import { nectaryHoney } from './hive';
import { crafted } from './ground.test-helper';
import { acted } from './cadence.test-helper';
import { D } from './num';

const sorted = (keys: readonly string[]) => [...keys].sort();
/** `state` with ♀ at level 2, where she grants the nectary: an hour and a half credited, hours play could reach, spread to keep the test fast. */
const venus = (state: GameState): GameState => ({ ...state, planetTime: { ...state.planetTime, Venus: 1.5 * 3600 } });
const keys = (s: GameState) => mapCells(shellOf(s)).map((p) => p.key);

// A new game's hive holds 0,0, 1,0, 1,-1 and 0,1; here 2,0 (a ×8 deposit, set by hand: Lilith's are fixed elsewhere, #344) and 2,-1 are the hive's too, so a building on 1,0 has held ground and her ground beside it.
const s = crafted({ '2,0': { side: 'hive', yield: 8 }, '2,-1': { side: 'hive' } }, 60);

describe('what a building acts on (spec 04 and 07, the kinds)', () => {
  it('a nursery, a lodge and an armoury: only their own cell, since their place matters to nothing beside them', () => {
    for (const kind of ['nursery', 'lodge', 'armoury'] as const) expect(affects(s, kind, '1,0')).toEqual(['1,0']);
  });

  it('a nectary: the held deposits beside it', () => {
    expect(affects(s, 'nectary', '1,0')).toEqual(['2,0']);
  });

  it('a comb: only its own cell', () => {
    expect(affects(s, 'comb', '1,0')).toEqual(['1,0']);
  });

  it('agrees with the engine’s own rules on every cell, for every kind, from every held cell', () => {
    const rule: Record<BuildingKind, (b: Buildings, k: string) => boolean> = {
      nursery: (b, k) => b[k] === 'nursery',
      lodge: (b, k) => b[k] === 'lodge',
      armoury: (b, k) => b[k] === 'armoury',
      nectary: (b, k) => s.map.cells[k]!.side === 'hive' && s.map.cells[k]!.yield > 1 && nectaryHoney(shellOf(s), b, k) > 1,
      comb: (b, k) => b[k] === 'comb',
      chandlery: (b, k) => b[k] === 'chandlery',
    };
    for (const at of keys(s).filter((k) => s.map.cells[k]!.side === 'hive')) {
      for (const kind of BUILDING_KINDS) {
        const b: Buildings = { [at]: kind };
        expect(sorted(affects(s, kind, at)), `${kind} on ${at}`).toEqual(sorted(keys(s).filter((k) => rule[kind](b, k))));
      }
    }
  });
});

describe('a front cell’s attackers', () => {
  // On Propylaia, where 60 bees' 24 soldiers beat her recovery: the same ground held.
  const s = crafted({ '2,0': { side: 'hive' }, '2,-1': { side: 'hive' } }, 60, 'propylaia');

  it('a held front cell: none, since nothing presses the hive’s ground until her husks come (#344)', () => {
    expect(hiveFront(s).length).toBeGreaterThan(0);
    for (const key of hiveFront(s)) expect(attackers(s, key), key).toEqual([]);
  });

  it('a cell of hers the soldiers strike: the held cells they strike it from across its edges, where soldiers stand', () => {
    const struck = Object.keys(strikes(s));
    expect(struck.length).toBeGreaterThan(0);
    for (const key of struck) {
      const from = attackers(s, key);
      expect(from.length).toBeGreaterThan(0);
      for (const f of from) {
        expect(neighbours(shellOf(s), key)).toContain(f);
        expect(posts(s)[f]?.soldiers).toBeGreaterThan(0);
      }
    }
    // 60 bees: 24 soldiers; wide points at 1,1, struck across its three edges, the warmest first.
    expect(attackers(s, '1,1')).toEqual(['0,1', '1,0', '2,0']);
  });

  it('none for a cell of hers on the front no soldier strikes, or a cell off the front', () => {
    const idle = front(s).filter((k) => !(k in strikes(s)));
    expect(idle.length).toBeGreaterThan(0);
    for (const key of idle) expect(attackers(s, key)).toEqual([]);
    expect(attackers(s, '0,0')).toEqual([]);
    expect(attackers(s, '10,0')).toEqual([]);
  });
});

describe('the cells the map marks for a pointed cell', () => {
  it('a building’s cells, and on the front its attackers too, never the cell itself', () => {
    // A nectary on 1,0 acts on the held deposit beside it, 2,0; nothing presses 1,0 itself.
    const nectary = acted(venus(s), { type: 'place', kind: 'nectary', cell: '1,0', at: 0 });
    expect(related(nectary, '1,0')).toEqual(['2,0']);
    // A struck cell of hers: the post the soldiers strike it from.
    const struck = Object.keys(strikes(s))[0]!;
    expect(related(s, struck)).toEqual(attackers(s, struck));
    // A comb acts only on its own cell, so on 1,0 the map marks the cell's attackers alone.
    expect(related(acted(s, { type: 'place', kind: 'comb', cell: '1,0', at: 0 }), '1,0')).toEqual(attackers(s, '1,0'));
  });

  it('a held cell off the front with no building: none', () => {
    expect(related(s, '0,0')).toEqual([]);
  });

  it('a cell gone from the map: none', () => {
    expect(related(crafted({ '2,0': { side: 'hive', hold: D(1) } }), '99,99')).toEqual([]);
  });
});
