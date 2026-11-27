import { describe, expect, it } from 'vitest';
import { chokmahCell, grimoireEntries, hiveRates, linksBetween, PATHS, reveal, type GameState, type Variety } from './engine';
import { afterSaturn, laid } from './spirit.test-helper';

/** Citrinitas with the Abyss crossed: Rubedo. */
const rubedo = (): GameState => ({ ...afterSaturn(), abyssCrossed: true });

const active = (s: GameState) => hiveRates(s).paths.map((p) => p.path);
const strength = (s: GameState, path: string) => hiveRates(s).paths.find((p) => p.path === path)?.strength;

describe('the two Kether paths', () => {
  it('follow the Golden Dawn attributions, each with the Heart as one end, its letter and trump', () => {
    expect([PATHS.Beth.ends, PATHS.Beth.letter, PATHS.Beth.trump]).toEqual([['Kether', 'Saturn'], 'ב', 'Magician']);
    expect([PATHS.Gimel.ends, PATHS.Gimel.letter, PATHS.Gimel.trump]).toEqual([['Kether', 'Sun'], 'ג', 'High Priestess']);
  });

  for (const [path, glyph] of [['Beth', 'Kronos'], ['Gimel', 'Sol']] as const) {
    it(`${path} is active in Rubedo while ${glyph} lies in the chain bordering the Heart, at strength 1`, () => {
      // Ring 2, joined to the Heart through a Hermes on ring 1.
      expect(strength(laid({ '1,0': 'Hermes', '2,0': glyph }, rubedo()), path)).toBe(1);
    });

    it(`${path} is not active while ${glyph}’s chain does not border the Heart`, () => {
      // Ring 2 and 3, with nothing on ring 1.
      expect(active(laid({ '2,0': 'Hermes', '3,0': glyph }, rubedo()))).not.toContain(path);
    });

    it(`${path} is absent before Rubedo`, () => {
      expect(active(laid({ '1,0': 'Hermes', '2,0': glyph }))).not.toContain(path);
    });
  }

  it('scales by strength: two Sols bordering the Heart make Gimel 1 + 0.5·ln 2', () => {
    expect(strength(laid({ '1,0': 'Sol', '2,0': 'Sol' }, rubedo()), 'Gimel')).toBeCloseTo(1 + 0.5 * Math.log(2), 9);
  });

  it('draws each link from the Heart to the glyph', () => {
    const gimel = hiveRates(laid({ '1,0': 'Hermes', '2,0': 'Sol' }, rubedo())).paths.find((p) => p.path === 'Gimel');
    expect(gimel?.links).toEqual([[{ q: 0, r: 0 }, { q: 2, r: 0 }]]);
  });

  it('leaves the thirteen earlier paths as they were in Rubedo', () => {
    const layout = { '1,0': 'Sol', '2,0': 'Luna', '1,-1': 'Hermes' } as const;
    const before = hiveRates(laid(layout)).paths;
    const after = hiveRates(laid(layout, rubedo())).paths.filter((p) => p.path !== 'Gimel');
    expect(after).toEqual(before);
  });
});

/** A state with crystals on the given cells, keyed `q,r`. */
const crystalled = (s: GameState, ...keys: string[]): GameState => ({ ...s, hive: { ...s.hive, crystals: keys } });

describe('Beth (Heart–♄): qi leaving a crystal is drained 50% less, × strength', () => {
  // Sol on ring 2 routes through Kronos on ring 1, beside the Heart; Kronos stands on a crystal.
  const layout = { '1,0': 'Kronos', '2,0': 'Sol' } as const;
  const before = crystalled(laid(layout), '1,0');
  const after = crystalled(laid(layout, rubedo()), '1,0');

  it('halves the drain of the crystal cell at strength 1', () => {
    const drain = hiveRates(before).byCell['1,0']!.drain;
    expect(drain).toBeGreaterThan(0);
    expect(hiveRates(after).byCell['1,0']!.drain).toBeCloseTo(drain * 0.5, 9);
  });

  it('so the route makes more honey by exactly the qi it no longer loses', () => {
    const d = hiveRates(before).byCell['1,0']!.drain;
    expect(hiveRates(after).honey.div(hiveRates(before).honey).toNumber()).toBeCloseTo((1 - d * 0.5) / (1 - d), 9);
  });

  it('leaves a cell that is not a crystal as it was', () => {
    expect(hiveRates(laid(layout, rubedo())).byCell['1,0']!.drain).toBe(hiveRates(laid(layout)).byCell['1,0']!.drain);
  });

  it('scales by strength', () => {
    // A second Kronos in the chain, outward of Sol: strength 1 + 0.5·ln 2, sparing 67% of the drain.
    const two = { ...layout, '3,0': 'Kronos' } as const;
    const d = hiveRates(crystalled(laid(two), '1,0')).byCell['1,0']!.drain;
    const s = 1 + 0.5 * Math.log(2);
    expect(hiveRates(crystalled(laid(two, rubedo()), '1,0')).byCell['1,0']!.drain).toBeCloseTo(d * (1 - 0.5 * s), 9);
  });
});

describe('Gimel (Heart–☉): Spirit reaching the Heart +50%, × strength', () => {
  // Shemesh beside the Heart sends Sol's qi into it as Spirit, and is ☉ in the Heart's chain.
  const layout = { '1,0': 'Shemesh', '2,0': 'Sol' } as const;

  it('raises the Spirit arriving at the Heart by half × strength: two ☉ glyphs, 1 + 0.5·ln 2', () => {
    const spirit = hiveRates(laid(layout)).spirit;
    expect(spirit.gt(0)).toBe(true);
    const s = 1 + 0.5 * Math.log(2);
    expect(strength(laid(layout, rubedo()), 'Gimel')).toBeCloseTo(s, 9);
    expect(hiveRates(laid(layout, rubedo())).spirit.div(spirit).toNumber()).toBeCloseTo(1 + 0.5 * s, 9);
  });

  it('leaves qi that is not Spirit as it was', () => {
    const plain = { '1,0': 'Sol', '2,0': 'Luna' } as const;
    expect(hiveRates(laid(plain, rubedo())).honey.eq(hiveRates(laid(plain)).honey)).toBe(true);
  });
});

describe('the Kether paths’ Grimoire entries', () => {
  const appeared = (s: GameState) => grimoireEntries(reveal(s)).map((e) => e.concept);

  for (const [path, glyph] of [['Beth', 'Kronos'], ['Gimel', 'Sol']] as const) {
    it(`${path}’s entry appears when ${path} is first active, and not before`, () => {
      expect(appeared(laid({ '1,0': 'Hermes', '2,0': glyph }))).not.toContain(path);
      expect(appeared(laid({ '2,0': 'Hermes', '3,0': glyph }, rubedo()))).not.toContain(path);
      expect(appeared(laid({ '1,0': 'Hermes', '2,0': glyph }, rubedo()))).toContain(path);
    });
  }
});

describe('the anchor rule, for the Chokmah and Malkuth paths to come', () => {
  /** Rubedo with `layout` laid and the hive's Supernals cell on 5,0, a ring-5 cell outward of 4,0. */
  const atTheRim = (layout: Record<string, Variety>): GameState => {
    const s = laid(layout, rubedo());
    return { ...s, hive: { ...s.hive, sanctums: { ...s.hive.sanctums, Supernals: '5,0' } } };
  };

  it('finds the Supernals cell for Chokmah', () => {
    expect(chokmahCell(atTheRim({}).hive)).toBe('5,0');
  });

  it('makes Chokmah a glyph on the Supernals cell, in a chain with the other end', () => {
    const { hive } = atTheRim({ '3,0': 'Sol', '4,0': 'Hermes', '5,0': 'Luna' });
    expect(linksBetween(hive, ['Chokmah', 'Sun'])).toEqual([[{ q: 5, r: 0 }, { q: 3, r: 0 }]]);
    expect(linksBetween(atTheRim({ '3,0': 'Sol', '4,0': 'Hermes' }).hive, ['Chokmah', 'Sun'])).toEqual([]);
  });

  it('makes Malkuth each glyph on ring 5 but the Supernals cell’s', () => {
    const { hive } = atTheRim({ '4,0': 'Luna', '5,0': 'Hermes', '5,-1': 'Hermes', '3,1': 'Hermes' });
    expect(linksBetween(hive, ['Moon', 'Malkuth'])).toEqual([[{ q: 4, r: 0 }, { q: 5, r: -1 }]]);
  });

  it('never links a cell with itself: a lone ☽ glyph on ring 5 is not ☽–ring 5', () => {
    expect(linksBetween(atTheRim({ '5,-1': 'Luna' }).hive, ['Moon', 'Malkuth'])).toEqual([]);
  });

  it('makes Kether the Heart, for a chain that borders it, and only such a chain', () => {
    const { hive } = atTheRim({ '1,0': 'Hermes', '3,0': 'Hermes' });
    expect(linksBetween(hive, ['Kether', 'Mercury'])).toEqual([[{ q: 0, r: 0 }, { q: 1, r: 0 }]]);
  });
});
