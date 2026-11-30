import { describe, expect, it } from 'vitest';
import { disclosure, grimoireEntries, hiveRates, initialState, keyOf, reveal, type GameState } from './engine';
import { eq, gt } from './num';
import { FOUR, laid, THREE } from './spirit.test-helper';

const routeFrom = (s: GameState, k: string) => hiveRates(s).routes.find((r) => keyOf(r.source) === k)!;

describe('a meeting', () => {
  it('turns the qi leaving a glyph with all four elements around it into Spirit', () => {
    const route = routeFrom(laid(FOUR), '3,0');
    expect(route.cells?.map(keyOf)).toEqual(['3,0', '2,1', '2,0', '1,0', '0,0']);
    expect(route.tints).toEqual([null, 'Earth', 'Spirit', 'Spirit', 'Spirit']);
  });

  it('makes no Spirit with only three elements around it', () => {
    const s = laid(THREE);
    expect(routeFrom(s, '3,0').tints).toEqual([null, 'Earth', 'Air', 'Water', 'Water']);
    expect(eq(hiveRates(s).spirit, 0)).toBe(true);
    expect(hiveRates(s).byCell['2,0']?.meeting).toBe(false);
  });

  it('keeps Spirit Spirit through a tinting glyph: Luna downstream leaves it Spirit', () => {
    expect(routeFrom(laid(FOUR), '3,0').tints?.slice(3)).toEqual(['Spirit', 'Spirit']);
  });

  it('marks only the meeting, and reports the Spirit focusing on from each cell', () => {
    const { byCell } = hiveRates(laid(FOUR));
    expect(Object.keys(byCell).filter((k) => byCell[k]!.meeting)).toEqual(['2,0']);
    expect(gt(byCell['2,0']!.spirit, 0)).toBe(true);
    expect(gt(byCell['1,0']!.spirit, 0)).toBe(true);
    // Upstream of the meeting, and on the Ares route, nothing is Spirit.
    for (const k of ['3,0', '2,1', '2,-1', '3,-2']) expect(eq(byCell[k]!.spirit, 0), k).toBe(true);
  });

  it('reports the Spirit qi/s arriving at the Heart: what flows on from the last cell', () => {
    const rates = hiveRates(laid(FOUR));
    // Only the route through the meeting carries Spirit; Luna passes it, and the Ares route's Fire, on to the Heart.
    expect(gt(rates.spirit, 0)).toBe(true);
    expect(eq(rates.spirit, rates.byCell['1,0']!.spirit)).toBe(true);
  });

  it('counts a Conduit as a meeting too, its own tint the one carried in', () => {
    // A Conduit tints nothing: in M's place it leaves Earth, with Fire and Water beside it but no Air.
    expect(hiveRates(laid({ ...FOUR, '2,0': 'Conduit' })).byCell['2,0']?.meeting).toBe(false);
    // Hermes (🜁) in T's place, and Luna (🜄) on (1,1) fed by a Sol on (0,2), complete the four.
    const s = laid({ ...FOUR, '2,0': 'Conduit', '1,0': 'Hermes', '1,1': 'Luna', '0,2': 'Sol' });
    expect(hiveRates(s).byCell['2,0']?.meeting).toBe(true);
    expect(routeFrom(s, '3,0').tints).toEqual([null, 'Earth', 'Spirit', 'Spirit', 'Spirit']);
  });
});

describe('Spirit at the Heart', () => {
  it('makes honey with no triplicity bonus, whatever the signs', () => {
    const s = laid(FOUR);
    const levels = { Aries: 10, Leo: 10, Sagittarius: 10, Taurus: 10, Virgo: 10, Capricorn: 10, Gemini: 10, Libra: 10, Aquarius: 10, Cancer: 10, Scorpio: 10, Pisces: 10 };
    const rates = hiveRates({ ...s, zodiac: levels });
    // The Spirit route's honey is its Spirit qi/s, ×1.
    expect(eq(rates.bySource['3,0']!, rates.spirit)).toBe(true);
  });

  it('takes the Queen honey multiplier', () => {
    const s = laid(FOUR);
    const plain = hiveRates(s);
    const crowned = hiveRates({ ...s, queen: { multiplier: 1 } });
    expect(gt(crowned.bySource['3,0']!, plain.bySource['3,0']!)).toBe(true);
    expect(eq(crowned.spirit, plain.spirit)).toBe(true);
  });
});

describe('the first Spirit', () => {
  const appeared = (s: GameState) => grimoireEntries(s).map((e) => e.concept);

  it('reveals the Grimoire’s Spirit entry and discloses `spirit` the first time Spirit forms', () => {
    const met = reveal(laid(FOUR));
    expect(appeared(met)).toContain('Spirit');
    expect(disclosure(met)).toContain('spirit');
  });

  it('reveals neither while only three elements meet', () => {
    const three = reveal(laid(THREE));
    expect(appeared(three)).not.toContain('Spirit');
    expect(disclosure(three)).not.toContain('spirit');
  });

  it('keeps both once the meeting is taken apart', () => {
    const met = reveal(laid(FOUR));
    const apart = reveal({ ...met, hive: laid(THREE).hive });
    expect(appeared(apart)).toContain('Spirit');
    expect(disclosure(apart)).toContain('spirit');
  });

  it('leaves a fresh state disclosing its eight things', () => {
    expect(disclosure(initialState())).toHaveLength(8);
  });
});
