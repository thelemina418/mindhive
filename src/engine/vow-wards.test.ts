/** The Wards vow (spec 17, #197): one qliphah per ring warded, taking diverted qi only from two glyphs at once; fulfilled, +1 permanent Conduit. */
import { describe, expect, it } from 'vitest';
import { eq, gt } from './num';
import { hexOf, hiveRates, keyOf, ring, vowsOn, wardsOf, type GameState, type Hex } from './engine';
import { acted, all, cleared, conquered, edited, inBivouac, laid, scenario, targeting, throughBivouac, unsealed, vowed, type Step } from './scenario.test-helper';

/** Through the bivouac, bound by Wards. */
const bound: Step = all(inBivouac(), vowed('Wards'), acted({ type: 'found', at: 0 }));

/** A first hive past ☿ and ♀, swarmed and founded bound by Wards. */
const warded = (): GameState => scenario(unsealed('Mercury', 'Venus'), bound);

describe('the wards', () => {
  it('a hive bound by Wards wards one qliphah in each ring it maps', () => {
    const s = warded();
    const wards = wardsOf(s.hive);
    expect(wards.map((k) => ring(hexOf(k)))).toEqual(Array.from({ length: s.hive.maxRadius }, (_, i) => i + 1));
    for (const k of wards) expect(s.hive.cells[k]?.kind).toBe('sealed');
  });

  it('a hive not bound by Wards has none', () => {
    expect(wardsOf(scenario(unsealed('Mercury', 'Venus'), all(inBivouac(), acted({ type: 'found', at: 0 }))).hive)).toEqual([]);
  });

  it('the Inspector names Wards on the warded qliphoth only', () => {
    const s = warded();
    const [ward] = wardsOf(s.hive);
    expect(vowsOn(s, hexOf(ward!))).toEqual(['Wards']);
    const other = Object.keys(s.hive.cells).find((k) => s.hive.cells[k]!.kind === 'sealed' && !wardsOf(s.hive).includes(k))!;
    expect(vowsOn(s, hexOf(other))).toEqual([]);
  });
});

/** A ring-1 qliphah bordering both cell A (1,0) and (0,-1). */
const NE: Hex = { q: 1, r: -1 };

/** `cell` warded, as Wards would ward it: an edit, for a layout of the test's choosing. */
const wardOn = (cell: Hex): Step =>
  edited((s) => {
    const c = s.hive.cells[keyOf(cell)];
    if (c?.kind !== 'sealed') throw new Error('no qliphah to ward');
    return {
      ...s,
      hive: {
        ...s.hive,
        cells: { ...s.hive.cells, [keyOf(cell)]: { ...c, ward: true } },
      },
    };
  });

describe('the ward rule', () => {
  const one = { '1,0': 'Sol' } as const;
  const two = { '2,-1': 'Sol', '1,0': 'Luna' } as const;

  it('a warded target takes no diverted qi from one glyph alone, and that qi reaches the Heart', () => {
    const plain = hiveRates(scenario(laid(one), targeting(NE)));
    expect(gt(plain.diversion[keyOf(NE)]!, 0)).toBe(true);
    const ward = scenario(laid(one), wardOn(NE), targeting(NE));
    const rates = hiveRates(ward);
    expect(eq(rates.diversion[keyOf(NE)]!, 0)).toBe(true);
    expect(eq(rates.forgone, 0)).toBe(true);
    expect(
      eq(
        rates.honey,
        hiveRates(
          scenario(
            laid(one),
            wardOn(NE),
            edited((s) => ({ ...s, hive: { ...s.hive, target: null } })),
          ),
        ).honey,
      ),
    ).toBe(true);
  });

  it('a Conduit beside a warded target counts as no glyph diverting: one glyph and a Conduit are refused', () => {
    // The Sol's route runs through the Conduit, both beside the target; only the Sol diverts.
    const withConduit = { '2,-1': 'Sol', '1,0': 'Conduit' } as const;
    const plain = scenario(unsealed('Mercury'), laid(withConduit), targeting(NE));
    const { byCell } = hiveRates(plain);
    expect(gt(byCell['1,0']!.through, 0)).toBe(true);
    expect(Object.values(byCell).filter((c) => gt(c.diverted, 0))).toHaveLength(1);
    const ward = scenario(unsealed('Mercury'), laid(withConduit), wardOn(NE), targeting(NE));
    expect(eq(hiveRates(ward).diversion[keyOf(NE)]!, 0)).toBe(true);
  });

  it('a warded target takes diverted qi while two glyphs divert into it at once, as an unwarded one would', () => {
    const plain = hiveRates(scenario(laid(two), targeting(NE)));
    const rates = hiveRates(scenario(laid(two), wardOn(NE), targeting(NE)));
    expect(gt(rates.diversion[keyOf(NE)]!, 0)).toBe(true);
    expect(eq(rates.diversion[keyOf(NE)]!, plain.diversion[keyOf(NE)]!)).toBe(true);
  });
});

describe('fulfilled', () => {
  /** The first ordinary qliphah, nearest the Heart. */
  const firstQliphah = (s: GameState): Hex =>
    hexOf(
      Object.keys(s.hive.cells).find((k) => {
        const c = s.hive.cells[k]!;
        return c.kind === 'sealed' && c.sanctum === null;
      })!,
    );
  const conduits = (s: GameState) => s.hive.allowance.sigils.Conduit;

  it('Wards fulfilled grants +1 Conduit in every hive founded after, kept through its conquests', () => {
    const plain = scenario(unsealed('Mercury', 'Venus'), throughBivouac());
    const rewarded = scenario(unsealed('Mercury', 'Venus'), bound, cleared, throughBivouac());
    expect(rewarded.vows.fulfilled).toEqual(['Wards']);
    expect(conduits(plain)).toBe(1);
    expect(conduits(rewarded)).toBe(2);
    expect(conduits(conquered(firstQliphah(rewarded))(rewarded))).toBe(2);
    expect(conduits(scenario(unsealed('Mercury', 'Venus'), bound, cleared, throughBivouac(), throughBivouac()))).toBe(2);
  });
});
