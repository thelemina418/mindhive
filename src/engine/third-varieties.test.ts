import { describe, expect, it } from 'vitest';
import { apply, availableVarieties, hiveRates, initialState, keyOf, levelThreshold, reveal, type GameState, type Planet, type Variety } from './engine';
import { eq, gt } from './num';
import { laid } from './spirit.test-helper';

/** A game with `hours` of credited time on `planet`: Citrinitas (♄ unsealed, one swarm) unless `arc` says Albedo. */
function withPlanet(planet: Planet, hours: number, arc: 'Albedo' | 'Citrinitas' = 'Citrinitas'): GameState {
  const s = initialState();
  const unsealed: Planet[] = arc === 'Citrinitas' ? ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] : ['Mercury', 'Venus', 'Mars', 'Jupiter'];
  return { ...s, swarms: 1, unsealed, planetTime: { [planet]: hours * 3600 } };
}

const THIRDS: [Planet, Variety, readonly Variety[]][] = [
  ['Moon', 'Levanah', ['Luna', 'Selene']],
  ['Mercury', 'Kokab', ['Hermes', 'Thoth']],
  ['Venus', 'Nogah', ['Aphrodite', 'Ishtar']],
];

describe.each(THIRDS)('%s’s third variety, %s: granted', (planet, third, firstTwo) => {
  const at = (hours: number, arc?: 'Albedo' | 'Citrinitas') => withPlanet(planet, hours, arc);

  it('is available from level 7 in Citrinitas, after the first two', () => {
    expect(availableVarieties(at(levelThreshold(7, planet) - 0.01), planet)).toEqual(firstTwo);
    expect(availableVarieties(at(levelThreshold(7, planet)), planet)).toEqual([...firstTwo, third]);
    expect(availableVarieties(at(levelThreshold(12, planet), 'Albedo'), planet)).toEqual(firstTwo);
  });

  it('is placed once granted, and refused before', () => {
    const place = (s: GameState) => apply(s, { type: 'place', variety: third, cell: { q: 1, r: 0 }, at: 0 }).hive.contents['1,0'];
    expect(place(at(levelThreshold(7, planet) - 0.01))).toBeUndefined();
    expect(place(at(levelThreshold(7, planet)))).toEqual({ kind: 'glyph', planet, variety: third });
  });

  it('reveals its Grimoire entry once granted, in place of the level-7 variety-to-come entry', () => {
    expect(reveal(at(levelThreshold(7, planet) - 0.01)).grimoire.appeared).not.toContain(third);
    const appeared = reveal(at(levelThreshold(7, planet))).grimoire.appeared;
    expect(appeared).toContain(third);
    expect(appeared).not.toContain(`${planet} 7`);
  });
});

/** The cells that are meetings in a hive's rates. */
const meetingsIn = (s: GameState): string[] =>
  Object.entries(hiveRates(s).byCell)
    .filter(([, c]) => c.meeting)
    .map(([k]) => k);

describe('Kokab (☿’s third): gathers the tints of its route', () => {
  /**
   * One straight spoke, a plain player's layout: Shemesh (4,0) 🜂, Luna (3,0)
   * 🜄, Kronos (2,0) 🜃, then the ☿ glyph on (1,0) 🜁 beside the Heart. No
   * cell has the four around it; only a glyph carrying the route's tints can meet.
   */
  const spoke = (mercury: Variety) => laid({ '4,0': 'Shemesh', '3,0': 'Luna', '2,0': 'Kronos', '1,0': mercury });

  it('makes a meeting of one route through Fire, Water and Earth glyphs', () => {
    const s = spoke('Kokab');
    // Kokab meets, and so does Kronos beside it, which reads the four in Kokab's qi.
    expect(meetingsIn(s).sort()).toEqual(['1,0', '2,0']);
    const rates = hiveRates(s);
    expect(hiveRates(s).routes.find((r) => keyOf(r.source) === '4,0')!.tints).toEqual(['Fire', 'Water', 'Spirit', 'Spirit', 'Spirit']);
    expect(gt(rates.spirit, 0)).toBe(true);
  });

  it('where Hermes or Thoth in the same cells make no meeting and no Spirit', () => {
    for (const plain of ['Hermes', 'Thoth'] as const) {
      expect(meetingsIn(spoke(plain))).toEqual([]);
      expect(eq(hiveRates(spoke(plain)).spirit, 0)).toBe(true);
    }
  });

  it('gathers only what its own walk carried: a route missing a tint does not meet there', () => {
    const s = laid({ '3,0': 'Sol', '2,0': 'Luna', '1,0': 'Kokab' });
    expect(meetingsIn(s)).toEqual([]);
  });
});

describe('Levanah (☽’s third): its Water meets across a cell', () => {
  /**
   * Kronos K (1,0) 🜃 carries Shemesh's (2,0) 🜂; Sol (1,-3) runs through the
   * ☽ glyph (1,-2) 🜄 and Hermes (1,-1) 🜁 to the Heart. Around K: Fire, Air,
   * its own Earth. The ☽ glyph is two cells from K in a straight line, Hermes between.
   */
  const across = (moon: Variety) => laid({ '2,0': 'Shemesh', '1,0': 'Kronos', '1,-3': 'Sol', '1,-2': moon, '1,-1': 'Hermes' });

  it('closes a meeting two cells away in a straight line', () => {
    expect(meetingsIn(across('Levanah'))).toEqual(['1,0']);
    expect(gt(hiveRates(across('Levanah')).spirit, 0)).toBe(true);
  });

  it('where Luna or Selene in the same cell make no meeting', () => {
    for (const plain of ['Luna', 'Selene'] as const) expect(meetingsIn(across(plain))).toEqual([]);
  });

  it('reaches only along the six straight lines', () => {
    // (0,-1) is two steps from K, but not in a straight line from it.
    const offLine = laid({ '2,0': 'Shemesh', '1,0': 'Kronos', '0,-2': 'Sol', '0,-1': 'Levanah', '1,-1': 'Hermes', '1,-2': 'Sol' });
    expect(meetingsIn(offLine)).toEqual([]);
  });
});

describe('Nogah (♀’s third): links between the straight lines', () => {
  const routeOf = (s: GameState, k: string) => hiveRates(s).routes.find((r) => keyOf(r.source) === k)!.cells?.map(keyOf) ?? null;

  it('links to a cell two steps away off the straight lines, both ways, the Heart included', () => {
    // Sol (3,0) is two steps from (1,1), between the E and SE lines; (1,1) is so from the Heart.
    expect(routeOf(laid({ '3,0': 'Sol', '1,1': 'Nogah' }), '3,0')).toEqual(['3,0', '1,1', '0,0']);
  });

  it('where Aphrodite or Ishtar in the same cell leave the Sol stranded', () => {
    for (const plain of ['Aphrodite', 'Ishtar'] as const) expect(routeOf(laid({ '3,0': 'Sol', '1,1': plain }), '3,0')).toBeNull();
  });

  it('does not link along a straight line: two steps straight is still two steps', () => {
    expect(routeOf(laid({ '3,0': 'Sol', '1,0': 'Nogah' }), '3,0')).toBeNull();
  });
});
