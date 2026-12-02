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

/** A Citrinitas game (♄ unsealed, one swarm) with `hours` of credited ♄ time. */
function citrinitas(hours: number): GameState {
  const s = initialState();
  const unsealed: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  return { ...s, swarms: 1, unsealed, planetTime: { Saturn: hours * 3600 } };
}

describe('Shabbathai (♄’s second variety): granted', () => {
  it('reveals its Grimoire entry once granted, in place of the ♄ level-3 variety-to-come entry', () => {
    expect(reveal(citrinitas(levelThreshold(3, 'Saturn') - 0.01)).grimoire.appeared).not.toContain('Shabbathai');
    const appeared = reveal(citrinitas(levelThreshold(3, 'Saturn'))).grimoire.appeared;
    expect(appeared).toContain('Shabbathai');
    expect(appeared).not.toContain('Saturn 3');
  });

  it('is available from ♄ level 3 in Citrinitas, alongside Kronos', () => {
    expect(availableVarieties(citrinitas(levelThreshold(3, 'Saturn') - 0.01), 'Saturn')).toEqual(['Kronos']);
    expect(availableVarieties(citrinitas(levelThreshold(3, 'Saturn')), 'Saturn')).toEqual(['Kronos', 'Shabbathai']);
  });

  it('comes alongside the level’s +1 allowance, which the grant leaves unchanged', () => {
    // Unsealed (1) + three levels (3): the same allowance whatever varieties it may be spent on.
    expect(planetAllowance(citrinitas(levelThreshold(3, 'Saturn')), 'Saturn')).toBe(4);
    expect(planetAllowance(citrinitas(levelThreshold(3, 'Saturn') - 0.01), 'Saturn')).toBe(3);
  });
});

/** Ring 2, the NE corner. */
const S: Hex = { q: 2, r: -2 };
/** Ring 2, between S and B along the ring; inward of it is A. */
const X: Hex = { q: 2, r: -1 };
/** Ring 2, beside X along the ring; its only inward neighbour is A. */
const B: Hex = { q: 2, r: 0 };
/** Ring 1, inward of X and of B. */
const A: Hex = { q: 1, r: 0 };
/** Ring 3, outward of X. */
const OUT: Hex = { q: 3, r: -1 };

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

describe('Shabbathai (♄): restriction', () => {
  /** Sol on S, `v` on X, Hermes on B and A: the short way runs S, X, A; the long way along ring 2 by B. */
  const route = (v: Variety) =>
    hiveRates(layout({ [keyOf(S)]: 'Sol', [keyOf(X)]: v, [keyOf(B)]: 'Hermes', [keyOf(A)]: 'Hermes' })).routes[0]?.cells;

  it('turns a route aside along its ring, where Hermes in its place steps straight inward', () => {
    expect(route('Hermes')).toEqual([S, X, A, HEART]);
    expect(route('Shabbathai')).toEqual([S, X, B, A, HEART]);
  });

  it('refuses a route from outward of it, where Kronos takes it', () => {
    const from = (v: Variety) => hiveRates(layout({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: v, [keyOf(A)]: 'Hermes' })).routes[0]?.cells;
    expect(from('Kronos')).toEqual([OUT, X, A, HEART]);
    expect(from('Shabbathai')).toBeNull();
  });

  it('closes the same sides to path contact: a Sol outward of it does not touch it, one beside it along its ring does', () => {
    expect(touchingPairs(layout({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: 'Shabbathai' }).hive, ['Saturn', 'Sun'])).toEqual([]);
    expect(touchingPairs(layout({ [keyOf(S)]: 'Sol', [keyOf(X)]: 'Shabbathai' }).hive, ['Saturn', 'Sun'])).toEqual([[X, S]]);
  });
});

describe('Shabbathai (♄): crystals', () => {
  /** Sol on S, its qi turned along ring 2 by a Shabbathai on X, on by B and A to the Heart. */
  const turned = () => layout({ [keyOf(S)]: 'Sol', [keyOf(X)]: 'Shabbathai', [keyOf(B)]: 'Hermes', [keyOf(A)]: 'Hermes' });
  /** A visible 10-minute session on `s`, ended. */
  const session = (s: GameState) => apply(advance(startFocus(s, 0), 600, 'focus'), { type: 'endFocus', at: 1_500_000 });
  const honey = (s: GameState) => hiveRates(s).honey.toNumber();

  it('a credited session crystallises the cell of a Shabbathai qi passes through', () => {
    expect(session(turned()).hive.crystals).toEqual([keyOf(X)]);
  });

  it('leaves the cell of a Shabbathai with no qi passing alone', () => {
    const idle = layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes', [keyOf(OUT)]: 'Shabbathai' });
    expect(session(idle).hive.crystals).toEqual([]);
  });

  it('its crystal multiplies the route along the ring by the crystal factor from then on (Zain active here: Sol beside it)', () => {
    const before = turned();
    const after = { ...before, hive: { ...before.hive, crystals: session(before).hive.crystals } };
    const zain = hiveRates(before).paths.find((p) => p.path === 'Zain')?.strength ?? 0;
    expect(honey(after) / honey(before)).toBeCloseTo(TUNING.crystal + TUNING.paths.Zain * zain, 9);
  });
});
