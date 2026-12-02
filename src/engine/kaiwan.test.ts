import { describe, expect, it } from 'vitest';
import {
  advance,
  apply,
  availableVarieties,
  HEART,
  hiveRates,
  initialState,
  keyOf,
  levelThreshold,
  planetAllowance,
  reveal,
  type CellKey,
  type GameState,
  type Hex,
  type Planet,
  type Variety,
} from './engine';
import { CATALOGUE, TUNING } from './catalogue';
import { startFocus } from './focus.test-helper';
import { touchingPairs } from './paths';

/** A game with ♄ unsealed and `hours` of credited ♄ time: Citrinitas, or Rubedo once the Abyss is `crossed`. */
function saturnAt(hours: number, crossed: boolean): GameState {
  const s = initialState();
  const unsealed: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  return { ...s, swarms: 3, unsealed, abyssCrossed: crossed, planetTime: { Saturn: hours * 3600 } };
}

describe('Kaiwan (♄’s third variety): granted', () => {
  it('reveals its Grimoire entry once granted in Rubedo, in place of the ♄ level-7 variety-to-come entry', () => {
    expect(reveal(saturnAt(levelThreshold(7, 'Saturn'), false)).grimoire.appeared).not.toContain('Kaiwan');
    expect(reveal(saturnAt(levelThreshold(7, 'Saturn') - 0.01, true)).grimoire.appeared).not.toContain('Kaiwan');
    const appeared = reveal(saturnAt(levelThreshold(7, 'Saturn'), true)).grimoire.appeared;
    expect(appeared).toContain('Kaiwan');
    expect(appeared).not.toContain('Saturn 7');
  });

  it('is available from ♄ level 7 in Rubedo, after Kronos and Shabbathai', () => {
    expect(availableVarieties(saturnAt(levelThreshold(7, 'Saturn') - 0.01, true), 'Saturn')).toEqual(['Kronos', 'Shabbathai']);
    expect(availableVarieties(saturnAt(levelThreshold(7, 'Saturn'), true), 'Saturn')).toEqual(['Kronos', 'Shabbathai', 'Kaiwan']);
  });

  it('is never available in Citrinitas, whatever ♄’s level', () => {
    expect(availableVarieties(saturnAt(levelThreshold(12, 'Saturn'), false), 'Saturn')).toEqual(['Kronos', 'Shabbathai']);
  });

  it('comes alongside the level’s +1 allowance, which the grant leaves unchanged', () => {
    // Unsealed (1) + seven levels (7), in either arc.
    expect(planetAllowance(saturnAt(levelThreshold(7, 'Saturn'), true), 'Saturn')).toBe(8);
    expect(planetAllowance(saturnAt(levelThreshold(7, 'Saturn'), false), 'Saturn')).toBe(8);
  });
});

/** Ring 3, outward of X and not beside B. */
const OUT: Hex = { q: 3, r: -2 };
/** Ring 2, an edge cell: its inward neighbours are A and C, its ring neighbours B and the NE corner. */
const X: Hex = { q: 2, r: -1 };
/** Ring 2, beside X along the ring. */
const B: Hex = { q: 2, r: 0 };
/** Ring 1, inward of X and of B. */
const A: Hex = { q: 1, r: 0 };

/** The first hive with `glyphs` laid out on opened cells, by editing the public state. */
function layout(glyphs: Partial<Record<CellKey, Variety>>): GameState {
  const s = initialState();
  const cells = { ...s.hive.cells };
  for (const k of Object.keys(glyphs)) cells[k] = { kind: 'open' };
  const contents = Object.fromEntries(
    Object.entries(glyphs).map(([k, v]) => [k, { kind: 'glyph', planet: CATALOGUE[v!].planet, variety: v! }]),
  ) as GameState['hive']['contents'];
  return { ...s, hive: { ...s.hive, cells, contents } };
}

const route = (glyphs: Partial<Record<CellKey, Variety>>) => hiveRates(layout(glyphs)).routes[0]?.cells ?? null;

describe('Kaiwan (♄): restriction', () => {
  it('takes a route from outward of it but turns it along its ring, where Hermes in its place steps straight inward', () => {
    const at = (v: Variety) => route({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: v, [keyOf(B)]: 'Hermes', [keyOf(A)]: 'Hermes' });
    expect(at('Hermes')).toEqual([OUT, X, A, HEART]);
    expect(at('Kaiwan')).toEqual([OUT, X, B, A, HEART]);
  });

  it('refuses the step inward, so with no ring neighbour to turn to a route through it never arrives', () => {
    expect(route({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: 'Kaiwan', [keyOf(A)]: 'Hermes' })).toBeNull();
  });

  it('on ring 1 never steps into the Heart', () => {
    expect(route({ [keyOf(X)]: 'Sol', [keyOf(A)]: 'Hermes' })).toEqual([X, A, HEART]);
    expect(route({ [keyOf(X)]: 'Sol', [keyOf(A)]: 'Kaiwan' })).toBeNull();
  });

  it('is the corner between a Kronos spoke and a Shabbathai ring', () => {
    expect(route({ [keyOf(OUT)]: 'Kronos', [keyOf({ q: 4, r: -2 })]: 'Sol', [keyOf(X)]: 'Kaiwan', [keyOf(B)]: 'Shabbathai', [keyOf({ q: 1, r: 1 })]: 'Hermes', [keyOf({ q: 0, r: 1 })]: 'Hermes' })).toEqual([
      { q: 4, r: -2 },
      OUT,
      X,
      B,
      { q: 1, r: 1 },
      { q: 0, r: 1 },
      HEART,
    ]);
  });

  it('closes the same sides to path contact: a Sol inward of it does not touch it, one outward does', () => {
    expect(touchingPairs(layout({ [keyOf(A)]: 'Sol', [keyOf(X)]: 'Kaiwan' }).hive, ['Saturn', 'Sun'])).toEqual([]);
    expect(touchingPairs(layout({ [keyOf(A)]: 'Sol', [keyOf(X)]: 'Kronos' }).hive, ['Saturn', 'Sun'])).toEqual([[X, A]]);
    expect(touchingPairs(layout({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: 'Kaiwan' }).hive, ['Saturn', 'Sun'])).toEqual([[X, OUT]]);
  });
});

describe('Kaiwan (♄): crystals', () => {
  /** Sol outward of a Kaiwan on X, its qi turned along ring 2 by B and in by A. */
  const turned = () => layout({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: 'Kaiwan', [keyOf(B)]: 'Hermes', [keyOf(A)]: 'Hermes' });
  /** A visible 10-minute session on `s`, ended. */
  const session = (s: GameState) => apply(advance(startFocus(s, 0), 600, 'focus'), { type: 'endFocus', at: 1_500_000 });

  it('a credited session crystallises the cell of a Kaiwan qi passes through', () => {
    expect(session(turned()).hive.crystals).toEqual([keyOf(X)]);
  });

  it('leaves the cell of a Kaiwan with no qi passing alone', () => {
    const idle = layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes', [keyOf(OUT)]: 'Kaiwan' });
    expect(session(idle).hive.crystals).toEqual([]);
  });

  it('its crystal multiplies the route by the crystal factor from then on (Zain active here: Sol beside it)', () => {
    const before = turned();
    const after = { ...before, hive: { ...before.hive, crystals: [keyOf(X)] } };
    const honey = (s: GameState) => hiveRates(s).honey.toNumber();
    const zain = hiveRates(before).paths.find((p) => p.path === 'Zain')?.strength ?? 0;
    expect(honey(after) / honey(before)).toBeCloseTo(TUNING.crystal + TUNING.paths.Zain * zain, 9);
  });
});
