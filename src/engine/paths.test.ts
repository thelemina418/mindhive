import { describe, expect, it } from 'vitest';
import { hiveRates, initialState, keyOf, touchingPairs, PATHS, type Action, type GameState, type Hex, type Variety } from './engine';
import { laid } from './spirit.test-helper';
import { laidOut } from './target.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const C: Hex = { q: 3, r: 0 };
const WEST: Hex = { q: -1, r: 0 };

/** The opening hive with `cells` opened as well and extra allowance, reached by editing only the hive. */
function opened(...cells: Hex[]): GameState {
  const s = initialState();
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    ...s,
    hive: {
      ...s.hive,
      maxRadius: 4,
      cells: { ...s.hive.cells, ...extra },
      allowance: { planets: { Sun: 3, Moon: 3, Mercury: 2, Venus: 2 }, sigils: {} },
    },
  };
}

const run = laidOut;
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const remove = (cell: Hex): Action => ({ type: 'remove', cell, at: 0 });
const names = (s: GameState) => hiveRates(s).paths.map((p) => p.path);

describe('Samekh (☉–☽)', () => {
  it('is active while a ☉ glyph borders a ☽ glyph, at strength 1 for one link', () => {
    const paths = hiveRates(run(initialState(), place('Sol', A), place('Luna', B))).paths;
    expect(paths.map((p) => [p.path, p.strength])).toEqual([['Samekh', 1]]);
  });

  it('is inactive with only one of the two planets placed', () => {
    expect(names(run(initialState(), place('Sol', A)))).toEqual([]);
    expect(names(run(initialState(), place('Luna', B)))).toEqual([]);
  });

  it('turns off when either glyph is removed', () => {
    const both = run(initialState(), place('Sol', A), place('Luna', B));
    expect(names(run(both, remove(A)))).toEqual([]);
    expect(names(run(both, remove(B)))).toEqual([]);
  });

  it('turns off when the ☉ beside the ☽ is removed, though another ☉ remains', () => {
    const chain = run(opened(C), place('Sol', A), place('Sol', B), place('Luna', C));
    expect(names(chain)).toEqual(['Samekh']);
    expect(names(run(chain, remove(B)))).toEqual([]);
  });

  it('is not joined through the Heart', () => {
    expect(names(run(opened(WEST), place('Sol', A), place('Luna', WEST)))).toEqual([]);
  });
});

describe('the contact rule (spec 15)', () => {
  it('lights no path for two glyphs joined only through a glyph of a third planet', () => {
    const s = run(opened(C), place('Sol', A), place('Hermes', B), place('Luna', C));
    expect(names(s)).not.toContain('Samekh');
  });

  it('lights a path across a run of Conduits alone, one link per touching pair', () => {
    const { hive } = laid({ '1,0': 'Sol', '2,0': 'Conduit', '3,0': 'Conduit', '4,0': 'Luna' });
    expect(touchingPairs(hive, ['Sun', 'Moon'])).toEqual([[{ q: 1, r: 0 }, { q: 4, r: 0 }]]);
  });

  it('lights none where the run holds a glyph between the Conduits', () => {
    const { hive } = laid({ '1,0': 'Sol', '2,0': 'Conduit', '3,0': 'Hermes', '4,-1': 'Conduit', '4,-2': 'Luna' });
    expect(touchingPairs(hive, ['Sun', 'Moon'])).toEqual([]);
  });

  it('counts a Thoth jump across one empty cell as bordering', () => {
    expect(touchingPairs(laid({ '1,0': 'Thoth', '3,0': 'Luna' }).hive, ['Mercury', 'Moon'])).toEqual([[{ q: 1, r: 0 }, { q: 3, r: 0 }]]);
    expect(touchingPairs(laid({ '1,0': 'Hermes', '3,0': 'Luna' }).hive, ['Mercury', 'Moon'])).toEqual([]);
  });

  it('counts a Nogah link to a cell two steps away between the lines as bordering', () => {
    // 1,0 + (1,0) + (1,−1): the cell between E and NE, two steps from Nogah.
    expect(touchingPairs(laid({ '1,0': 'Nogah', '3,-1': 'Luna' }).hive, ['Venus', 'Moon'])).toEqual([[{ q: 1, r: 0 }, { q: 3, r: -1 }]]);
    expect(touchingPairs(laid({ '1,0': 'Aphrodite', '3,-1': 'Luna' }).hive, ['Venus', 'Moon'])).toEqual([]);
  });
});

describe('path strength', () => {
  const NE: Hex = { q: 2, r: -1 };
  const NW: Hex = { q: 1, r: -1 };
  const strength = (s: GameState) => hiveRates(s).paths.find((p) => p.path === 'Samekh')?.strength;

  it('counts each touching (☉, ☽) pair: two ☉ beside one ☽ is 2 links, 1 + 0.5·ln 2 ≈ 1.3466', () => {
    const s = run(opened(NE), place('Sol', A), place('Sol', NE), place('Luna', B));
    expect(strength(s)).toBeCloseTo(1.346574, 6);
  });

  it('is ≈ 1.6931 for 4 links: two ☉ and two ☽, each ☉ beside each ☽', () => {
    const s = run(opened(NE, NW), place('Sol', A), place('Sol', NE), place('Luna', B), place('Luna', NW));
    expect(strength(s)).toBeCloseTo(1.693147, 6);
    expect(hiveRates(s).paths[0]!.pairs).toHaveLength(4);
  });

  it('counts touching pairs across the whole hive, not within one chain', () => {
    // A ☉–☽ pair east of the Heart and another west of it: two links.
    const W2: Hex = { q: -2, r: 0 };
    const s = run(opened(WEST, W2), place('Sol', A), place('Luna', B), place('Sol', WEST), place('Luna', W2));
    expect(strength(s)).toBeCloseTo(1.346574, 6);
  });

  it('does not count a ☉ two cells from the ☽, though one chain holds both', () => {
    const s = run(opened(C), place('Sol', A), place('Sol', B), place('Luna', C));
    expect(strength(s)).toBe(1);
  });
});

describe('Ayin (☉–☿): Sol emission +50% × strength', () => {
  const eqTo = (n: { toNumber(): number }, x: number) => expect(n.toNumber()).toBeCloseTo(x, 6);

  it('makes Sol on A emit 1.5 qi/s with Hermes on B: 3 qi/s after Sulphur, drained 20% to 2.4 honey/s', () => {
    const s = run(opened(), place('Sol', A), place('Hermes', B));
    expect(names(s)).toEqual(['Ayin']);
    eqTo(hiveRates(s).honey, 2.4);
  });

  it('scales with strength: two ☿ beside Sol give 1 + 0.5 × 1.3466 qi/s, ×2 and drained 15% ≈ 2.8446 honey/s', () => {
    // The second Hermes, on 2,-1, borders A, which now borders three sealed cells.
    const s = run(opened({ q: 2, r: -1 }), place('Sol', A), place('Hermes', B), place('Hermes', { q: 2, r: -1 }));
    eqTo(hiveRates(s).honey, 1.673287 * 2 * 0.85);
  });

  it('acts on every Sol in the hive, not only those in its component', () => {
    // Ayin from Sol on A and Hermes on B; Sol on W lies in another component. Each makes 3 qi/s,
    // drained 20% on A (four sealed neighbours) and 25% on W (five): 2.4 + 2.25.
    const s = run(opened(WEST), place('Sol', A), place('Hermes', B), place('Sol', WEST));
    eqTo(hiveRates(s).honey, 4.65);
  });
});

describe('Nun (☉–♀): stranded qi decays into the nearest route at 20% × strength', () => {
  const eqTo = (n: { toNumber(): number }, x: number) => expect(n.toNumber()).toBeCloseTo(x, 6);
  /** Two cells from A and three from the Heart, touching no occupied cell: always stranded here. */
  const FAR: Hex = { q: 3, r: -2 };

  it('without Nun, a stranded Sol makes nothing', () => {
    const s = run(opened(FAR), place('Sol', A), place('Sol', FAR));
    eqTo(hiveRates(s).honey, 1.6);
  });

  it('sends 20% of a stranded Sol’s 1 qi/s into the nearest route cell, flowing on from there', () => {
    // Route of Sol on A is [A, Heart]; FAR is nearest A, so 0.2 qi/s passes A's Sulphur and its
    // 20% drain like any other qi: 1.6 + 0.32.
    const s = run(opened(FAR), place('Sol', A), place('Aphrodite', B), place('Sol', FAR));
    expect(names(s)).toEqual(['Nun']);
    eqTo(hiveRates(s).honey, 1.92);
  });

  it('scales with strength: two ♀ beside Sol make 0.2 × 1.3466 × 2 × 0.85 ≈ 0.4578 more', () => {
    // The second ♀, on 1,1, borders A, which now borders three sealed cells: Sol on A makes 2 × 0.85.
    const s = run(opened(FAR, { q: 1, r: 1 }), place('Sol', A), place('Aphrodite', B), place('Aphrodite', { q: 1, r: 1 }), place('Sol', FAR));
    eqTo(hiveRates(s).honey, 1.7 + 0.2 * 1.346574 * 2 * 0.85);
  });

  it('carries the decayed qi through Luna downstream, fixing its share into Tide in focus', () => {
    // Sol on B routes through Luna on A; FAR's nearest route cell is B (distance 2): 0.2 → ×2,
    // drained 10% → 0.36 into Luna, which fixes 30% and passes the rest, drained 20%.
    const s = run(opened(FAR, { q: 2, r: 1 }), place('Sol', B), place('Luna', A), place('Aphrodite', { q: 2, r: 1 }), place('Sol', FAR));
    expect(names(s)).toEqual(['Samekh', 'Nun']); // ♀ on 2,1 does not touch Luna on A
    eqTo(hiveRates(s).tide, 0.54 + 0.108);
    eqTo(hiveRates(s).honey, 1.008 + 0.2016);
  });

  it('does nothing when there is no route to decay into', () => {
    const s = run(opened(FAR, { q: 3, r: -1 }), place('Sol', B), place('Aphrodite', { q: 3, r: -1 }), place('Sol', FAR));
    eqTo(hiveRates(s).honey, 0);
  });
});

describe('paths that change no rate without a target', () => {
  it('lists Resh, Tzaddi and Peh as active while changing no rate', () => {
    // Sol on W routes alone (2 qi/s, drained 25%: 1.5 honey/s); ☿ ☽ ♀ east of the Heart each touch the other two.
    const s = run(opened(WEST, { q: 2, r: -1 }), place('Sol', WEST), place('Hermes', A), place('Luna', B), place('Aphrodite', { q: 2, r: -1 }));
    expect(names(s)).toEqual(['Resh', 'Tzaddi', 'Peh']);
    expect(hiveRates(s).honey.toNumber()).toBe(1.5);
    expect(hiveRates(s).tide.toNumber()).toBe(0);
  });
});

describe('Tzaddi (♀–☽) and Peh (☿–♀) on conquest', () => {
  /** A ring-1 qliphah bordering A only; A borders four sealed cells, so its drain is 20%. */
  const BESIDE_A: Hex = { q: 1, r: -1 };
  /** C, NE and FAR_NE hold the path glyphs, a component apart from Sol on A. */
  const NE: Hex = { q: 3, r: -1 };
  const FAR_NE: Hex = { q: 4, r: -1 };
  const target: Action = { type: 'target', cell: BESIDE_A, at: 0 };
  const diverted = (s: GameState) => hiveRates(s).byCell[keyOf(A)]?.diverted;
  const eqTo = (n: { toNumber(): number } | undefined, x: number) => expect(n?.toNumber()).toBeCloseTo(x, 6);
  const solOnA = (...more: Action[]) => run(opened(C, NE, FAR_NE), place('Sol', A), ...more, target);

  // Sol on A: 2 qi/s leaves it before drain, 1.6 qi/s after.
  it('diverts 25% after drain without either path', () => {
    const s = solOnA();
    expect(names(s)).toEqual([]);
    eqTo(diverted(s), 0.4);
    eqTo(hiveRates(s).honey, 1.2);
  });

  it('with Tzaddi at strength 1, diverts 35% of the qi leaving a bordering glyph', () => {
    const s = solOnA(place('Luna', C), place('Aphrodite', NE));
    expect(names(s)).toEqual(['Tzaddi']);
    eqTo(diverted(s), 0.56);
    eqTo(hiveRates(s).honey, 1.04);
    eqTo(hiveRates(s).forgone, 0.56);
  });

  it('with Tzaddi at strength 1 + 0.5·ln 2 (two links), diverts 25 + 13.466 points', () => {
    const s = solOnA(place('Luna', C), place('Aphrodite', NE), place('Luna', FAR_NE));
    eqTo(diverted(s), 1.6 * 0.38465736);
  });

  it('with Peh, diverted qi from a drained glyph ignores the drain while onward qi is still drained', () => {
    const s = solOnA(place('Hermes', C), place('Aphrodite', NE));
    expect(names(s)).toEqual(['Peh']);
    eqTo(diverted(s), 0.5); // 25% of 2, undrained
    eqTo(hiveRates(s).diversion[keyOf(BESIDE_A)], 0.5);
    eqTo(hiveRates(s).honey, 1.2); // 75% of 2, drained 20%
  });

  it('with both, Tzaddi sets the share and Peh lifts the drain on it', () => {
    const s = solOnA(place('Luna', C), place('Aphrodite', NE), place('Hermes', FAR_NE));
    expect(names(s)).toEqual(['Resh', 'Tzaddi', 'Peh']);
    eqTo(diverted(s), 0.7); // 35% of 2
    eqTo(hiveRates(s).honey, 1.04); // 65% of 2, drained 20%
  });
});

describe('the path table', () => {
  it('writes each path’s base number into its effect sentence', () => {
    expect(Object.fromEntries(Object.entries(PATHS).map(([name, info]) => [name, info.effect]))).toEqual({
      Samekh: 'Tide releases ×1.5',
      Ayin: 'Sol emission +50%',
      Nun: 'Stranded qi decays into the nearest route at 20%',
      Resh: 'Breather length +20%',
      Tzaddi: 'Conquest diversion +10 points',
      Peh: 'Qi entering a qliphah ignores its drain',
      Teth: 'Qi diverted into the outer ring counts +50%',
      Lamed: 'Locked qliphoth take other qi at 25%',
      Yod: 'Sources emit +10% per ring from the Heart',
      Kaph: 'Qliphoth in the outer ring drain 50% less',
      Mem: 'A conquest weakens each qliphah beside it by 10%',
      Zain: 'A crystal’s factor +0.5',
      Cheth: 'Qi diverted counts +25% against resistance',
      Beth: 'Qi leaving a crystal is drained 50% less',
      Gimel: 'Spirit reaching the Heart +50%',
      Tav: 'Tide fixed +50%',
      Shin: 'Qi diverted into ring 5 counts +25%',
      Qoph: 'Qi leaving a ring-5 glyph is drained 50% less',
      Aleph: 'The Stone fills +25%',
      Daleth: 'A crystal’s factor +0.25 per further crystal',
      Heh: 'Sources emit +20%',
      Vav: 'Zeus’s factor +0.25',
    });
  });
});

describe('PathInfo.honey', () => {
  it('flags exactly the paths whose effect changes the honey made', () => {
    const honey = Object.entries(PATHS).filter(([, info]) => info.honey).map(([path]) => path);
    expect(new Set(honey)).toEqual(new Set(['Samekh', 'Ayin', 'Nun', 'Tzaddi', 'Yod', 'Kaph', 'Zain', 'Beth', 'Gimel', 'Daleth', 'Heh', 'Vav', 'Tav', 'Qoph']));
  });
});
