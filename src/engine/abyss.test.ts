import { describe, expect, it } from 'vitest';
import { advance, apply, CONCEPTS, disclosure, generateHive, initialState, jellyGain, reveal, hexOf, isMapped, hiveRates, keyOf, neighbours, ring, type CellState, type Element, type GameState, type Hex, type Planet } from './engine';
import { FOUR, laid, THREE } from './spirit.test-helper';
import { TUNING } from './catalogue';
import { D, eq, gt } from './num';
import { besideSaturn, SATURN_JELLY, saturnHive } from './saturn.test-helper';
import { ABYSS_JELLY, besideSupernals, citrinitasState } from './abyss.test-helper';
import { isTargetable } from './target';
import { startFocus } from './focus.test-helper';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const FOUR_SEALED: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];
const OPENING: Hex[] = [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }];
const near = (a: Hex, b: Hex) => keyOf(a) === keyOf(b) || neighbours(a).some((n) => keyOf(n) === keyOf(b));

describe('the Supernals sanctum', () => {
  it('lies in ring 5, bordering two ring-4 cells, never beside another sanctum or an opening cell', () => {
    for (const seed of SEEDS) {
      for (const hive of [generateHive(seed, 3, ALL, SATURN_JELLY), generateHive(seed, 2, FOUR_SEALED, SATURN_JELLY)]) {
        const site = hexOf(hive.sanctums.Supernals!);
        expect(ring(site)).toBe(5);
        expect(neighbours(site).filter((n) => ring(n) === 4)).toHaveLength(2);
        for (const p of ALL) if (hive.sanctums[p]) expect(near(site, hexOf(hive.sanctums[p]))).toBe(false);
        for (const o of OPENING) expect(near(site, o)).toBe(false);
      }
    }
  });

  it('is placed where the seed says', () => {
    expect(new Set(SEEDS.map((s) => generateHive(s, 3, ALL, SATURN_JELLY).sanctums.Supernals)).size).toBeGreaterThan(10);
  });

  it('is placed only where the ♄ sanctum is mapped', () => {
    expect(generateHive(1, 2, FOUR_SEALED).sanctums.Supernals).toBeUndefined();
    expect(generateHive(1, 1, ['Mercury', 'Venus']).sanctums.Supernals).toBeUndefined();
  });

  it('is mapped only in a hive founded once the swarms have paid `abyssJelly` royal jelly in all; before, its site is kept but unmapped', () => {
    const before = generateHive(1, 3, ALL, D(TUNING.abyssJelly - 1));
    const after = generateHive(1, 3, ALL, D(TUNING.abyssJelly));
    expect(before.sanctums.Supernals).toBe(after.sanctums.Supernals);
    expect(before.cells[before.sanctums.Supernals!]).toEqual({ kind: 'unmapped' });
    expect(after.cells[after.sanctums.Supernals!]).toMatchObject({ kind: 'sealed', sanctum: 'Supernals' });
    expect(isMapped(before, hexOf(before.sanctums.Supernals!))).toBe(false);
    const { [before.sanctums.Supernals!]: _b, ...restBefore } = before.cells;
    const { [after.sanctums.Supernals!]: _a, ...restAfter } = after.cells;
    expect(restBefore).toEqual(restAfter);
  });

  it('opens once the Abyss is crossed, whatever the jelly paid', () => {
    const hive = generateHive(1, 3, ALL, SATURN_JELLY, true);
    expect(hive.cells[hive.sanctums.Supernals!]).toEqual({ kind: 'open' });
  });

  it('is a Spirit-locked sealed sanctum at the Supernals multiple of ring 4', () => {
    const hive = generateHive(1, 3, ALL, ABYSS_JELLY);
    const cell = hive.cells[hive.sanctums.Supernals!]!;
    expect(cell).toMatchObject({ kind: 'sealed', sanctum: 'Supernals', lock: 'Spirit' });
    const ring4 = TUNING.resistance.Citrinitas.rings[3]!;
    const multiple = TUNING.resistance.Citrinitas.sanctums.Supernals!;
    expect(multiple).toBeGreaterThanOrEqual(100);
    expect(cell.kind === 'sealed' && eq(cell.resistance, D(ring4 * multiple).mul(D(TUNING.conquest.swarmFactor).pow(3)))).toBe(true);
  });

  it('leaves the rest of ring 5 unmapped', () => {
    const before = generateHive(42, 3, ALL, ABYSS_JELLY);
    const { [before.sanctums.Supernals!]: _s, ...rest } = before.cells;
    for (const [k, c] of Object.entries(rest)) if (ring(hexOf(k)) === 5) expect(c.kind).toBe('unmapped');
  });
});

/** `s` with a Supernals sanctum on `cell`, targeted, by editing only the hive. */
const supernalsAt = (s: GameState, cell: Hex, lock: Element | 'Supernals' = 'Supernals'): GameState => {
  const k = keyOf(cell);
  const sealed: CellState =
    lock === 'Supernals'
      ? { kind: 'sealed', sanctum: 'Supernals', resistance: D(1e6), lock: 'Spirit' }
      : { kind: 'sealed', sanctum: null, resistance: D(1e6), lock };
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [k]: sealed }, target: cell, sanctums: { ...s.hive.sanctums, Supernals: k } } };
};
/** Beside Luna T (1,0), downstream of the meeting, and beside no other glyph of THREE. */
const BESIDE_T: Hex = { q: 1, r: -1 };
const diverted = (s: GameState) => hiveRates(s).diversion[keyOf(BESIDE_T)]!;

describe('the Supernals sanctum is Spirit only', () => {
  it('takes the Spirit leaving a meeting', () => {
    expect(gt(diverted(supernalsAt(laid(FOUR), BESIDE_T)), 0)).toBe(true);
  });

  it('takes none of any other qi', () => {
    expect(eq(diverted(supernalsAt(laid(THREE), BESIDE_T)), 0)).toBe(true);
  });

  it('takes none with Lamed, which lets a locked qliphah take other qi', () => {
    // Ares beside Sol S makes Lamed; a Fire-locked qliphah then takes some of T's Water.
    const lamed = { ...THREE, '4,-1': 'Ares' } as const;
    expect(hiveRates(laid(lamed)).paths.map((p) => p.path)).toContain('Lamed');
    expect(gt(diverted(supernalsAt(laid(lamed), BESIDE_T, 'Fire')), 0)).toBe(true);
    expect(eq(diverted(supernalsAt(laid(lamed), BESIDE_T)), 0)).toBe(true);
  });
});

describe('reaching the Supernals sanctum', () => {
  it('can be targeted once it borders the hive, though it lies beyond the radius', () => {
    const before = citrinitasState();
    const site = hexOf(before.hive.sanctums.Supernals!);
    expect(apply(before, { type: 'target', cell: site, at: 0 }).hive.target).toBeNull();
    const { cell, state } = besideSupernals();
    expect(apply(state, { type: 'target', cell, at: 0 }).hive.target).toEqual(cell);
  });

  it('is mapped only once ♄ is unsealed (in a hive founded with `abyssJelly` paid)', () => {
    const albedo = { ...saturnHive(), hive: generateHive(1, 2, FOUR_SEALED, ABYSS_JELLY) };
    expect(isMapped(albedo.hive, hexOf(albedo.hive.sanctums.Supernals!))).toBe(false);
    const fell = { ...albedo.hive, cells: { ...albedo.hive.cells, [albedo.hive.sanctums.Saturn!]: { kind: 'open' as const } } };
    expect(isMapped(fell, hexOf(albedo.hive.sanctums.Supernals!))).toBe(true);
    const c = citrinitasState().hive;
    expect(isMapped(c, hexOf(c.sanctums.Supernals!))).toBe(true);
  });

  it('cannot be reached in the Albedo hive ♄ fell in: it borders no cell of the hive', () => {
    const { state } = besideSaturn();
    const site = hexOf(state.hive.sanctums.Supernals!);
    const fell = { ...state.hive, cells: { ...state.hive.cells, [state.hive.sanctums.Saturn!]: { kind: 'open' as const } } };
    expect(isTargetable(fell, site)).toBe(false);
  });
});

describe('crossing the Abyss', () => {
  /** The meeting fixture in a Citrinitas game, its Supernals sanctum beside T one qi short, then a minute of visible focus. */
  const crossing = (): GameState => {
    const s = supernalsAt({ ...laid(FOUR), swarms: 3, unsealed: ALL }, BESIDE_T);
    const nearly = { ...s, absorbed: { [keyOf(BESIDE_T)]: D(1e6 - 1) } };
    return advance(startFocus(nearly, 0), 60, 'focus');
  };

  it('starts not crossed', () => {
    expect(initialState().abyssCrossed).toBe(false);
  });

  it('is recorded when the Supernals sanctum is conquered, unsealing no planet', () => {
    const crossed = crossing();
    expect(crossed.hive.cells[keyOf(BESIDE_T)]!.kind).toBe('open');
    expect(crossed.abyssCrossed).toBe(true);
    expect(crossed.unsealed).toEqual(ALL);
  });

  it('counts as a sanctum for royal jelly', () => {
    const crossed = apply(crossing(), { type: 'endFocus', at: 60_000 });
    const plain = { ...crossed, hive: { ...crossed.hive, sanctums: {} } };
    expect(jellyGain({ ...crossed, hiveHoney: D(0) }).toNumber()).toBe(jellyGain({ ...plain, hiveHoney: D(0) }).toNumber() + TUNING.jelly.sanctum);
  });

  it('is kept by every swarm, whose hives lay the Supernals cell open', () => {
    const ended = apply(crossing(), { type: 'endFocus', at: 60_000 });
    const swarmed = apply(apply(ended, { type: 'dismiss', at: 60_000 }), { type: 'swarm', at: 60_000 });
    expect(swarmed.swarms).toBe(4);
    expect(swarmed.abyssCrossed).toBe(true);
    expect(swarmed.hive.cells[swarmed.hive.sanctums.Supernals!]).toEqual({ kind: 'open' });
  });
});

describe('the Abyss on the screen', () => {
  it('is disclosed once ♄ is unsealed, in the hive it fell in too', () => {
    expect(disclosure(saturnHive())).not.toContain('abyss');
    // ♄ falls in: its cell opens and the planet is unsealed.
    const fell = saturnHive();
    const opened = { ...fell.hive, cells: { ...fell.hive.cells, [fell.hive.sanctums.Saturn!]: { kind: 'open' } as const } };
    expect(disclosure({ ...fell, hive: opened, unsealed: ALL })).toContain('abyss');
    expect(disclosure(citrinitasState())).toContain('abyss');
  });

  it('gives the Grimoire its Abyss entry once ♄ is unsealed, after Kronos', () => {
    expect(reveal(saturnHive()).grimoire.appeared).not.toContain('Abyss');
    const appeared = reveal(citrinitasState()).grimoire.appeared;
    expect(appeared).toContain('Abyss');
    expect(CONCEPTS.indexOf('Abyss')).toBeGreaterThan(CONCEPTS.indexOf('Kronos'));
  });
});
