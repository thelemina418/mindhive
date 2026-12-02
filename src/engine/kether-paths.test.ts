import { describe, expect, it } from 'vitest';
import { chokmahCell, grimoireEntries, hiveRates, touchingPairs, PATHS, reveal, type GameState, type Variety } from './engine';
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
    it(`${path} is active in Rubedo while ${glyph} lies beside the Heart, at strength 1`, () => {
      expect(strength(laid({ '1,0': glyph }, rubedo()), path)).toBe(1);
    });

    it(`${path} is active while Conduits alone join ${glyph} to the Heart`, () => {
      expect(strength(laid({ '1,0': 'Conduit', '2,0': glyph }, rubedo()), path)).toBe(1);
    });

    it(`${path} is not active while ${glyph} reaches the Heart only through another glyph`, () => {
      expect(active(laid({ '1,0': 'Hermes', '2,0': glyph }, rubedo()))).not.toContain(path);
    });

    it(`${path} is absent before Rubedo`, () => {
      expect(active(laid({ '1,0': glyph }))).not.toContain(path);
    });
  }

  it('scales by strength: two Sols beside the Heart make Gimel 1 + 0.5·ln 2', () => {
    expect(strength(laid({ '1,0': 'Sol', '1,-1': 'Sol' }, rubedo()), 'Gimel')).toBeCloseTo(1 + 0.5 * Math.log(2), 9);
    expect(strength(laid({ '1,0': 'Sol', '2,0': 'Sol' }, rubedo()), 'Gimel')).toBe(1);
  });

  it('draws each link from the Heart to the glyph', () => {
    const gimel = hiveRates(laid({ '1,0': 'Conduit', '2,0': 'Sol' }, rubedo())).paths.find((p) => p.path === 'Gimel');
    expect(gimel?.pairs).toEqual([[{ q: 0, r: 0 }, { q: 2, r: 0 }]]);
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
    // A second Kronos beside the Heart, off the route: strength 1 + 0.5·ln 2, sparing 67% of the drain.
    const two = { ...layout, '-1,0': 'Kronos' } as const;
    const d = hiveRates(crystalled(laid(two), '1,0')).byCell['1,0']!.drain;
    const s = 1 + 0.5 * Math.log(2);
    expect(hiveRates(crystalled(laid(two, rubedo()), '1,0')).byCell['1,0']!.drain).toBeCloseTo(d * (1 - 0.5 * s), 9);
  });
});

describe('Gimel (Heart–☉): Spirit reaching the Heart +50%, × strength', () => {
  // Shemesh beside the Heart sends Sol's qi into it as Spirit, and is the one ☉ touching the Heart: Sol on ring 2 is not.
  const layout = { '1,0': 'Shemesh', '2,0': 'Sol' } as const;

  it('raises the Spirit arriving at the Heart by half × strength: one ☉ glyph beside the Heart, strength 1', () => {
    const spirit = hiveRates(laid(layout)).spirit;
    expect(spirit.gt(0)).toBe(true);
    expect(strength(laid(layout, rubedo()), 'Gimel')).toBe(1);
    expect(hiveRates(laid(layout, rubedo())).spirit.div(spirit).toNumber()).toBeCloseTo(1.5, 9);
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
      expect(appeared(laid({ '1,0': glyph }))).not.toContain(path);
      expect(appeared(laid({ '1,0': 'Hermes', '2,0': glyph }, rubedo()))).not.toContain(path);
      expect(appeared(laid({ '1,0': glyph }, rubedo()))).toContain(path);
    });
  }
});

describe('the anchor rule (spec 15): touched on or beside, or joined by Conduits alone', () => {
  /** Rubedo with `layout` laid and the hive's Supernals cell on 5,0, a ring-5 cell outward of 4,0. */
  const atTheRim = (layout: Record<string, Variety | 'Conduit'>): GameState => {
    const s = laid(layout, rubedo());
    return { ...s, hive: { ...s.hive, sanctums: { ...s.hive.sanctums, Supernals: '5,0' } } };
  };
  const links = (layout: Record<string, Variety | 'Conduit'>, ends: Parameters<typeof touchingPairs>[1]) => touchingPairs(atTheRim(layout).hive, ends);

  it('finds the Supernals cell for Chokmah', () => {
    expect(chokmahCell(atTheRim({}).hive)).toBe('5,0');
  });

  it('touches Chokmah with a glyph on the Supernals cell or beside it', () => {
    expect(links({ '5,0': 'Sol' }, ['Chokmah', 'Sun'])).toEqual([[{ q: 5, r: 0 }, { q: 5, r: 0 }]]);
    expect(links({ '4,0': 'Sol' }, ['Chokmah', 'Sun'])).toEqual([[{ q: 5, r: 0 }, { q: 4, r: 0 }]]);
  });

  it('touches Chokmah through a run of Conduits alone, and never through another glyph', () => {
    expect(links({ '2,0': 'Sol', '3,0': 'Conduit', '4,0': 'Conduit' }, ['Chokmah', 'Sun'])).toEqual([[{ q: 5, r: 0 }, { q: 2, r: 0 }]]);
    expect(links({ '3,0': 'Sol', '4,0': 'Hermes', '5,0': 'Luna' }, ['Chokmah', 'Sun'])).toEqual([]);
  });

  it('touches Malkuth with a glyph on a ring-5 cell, one link each', () => {
    expect(links({ '5,-1': 'Luna' }, ['Moon', 'Malkuth'])).toEqual([[{ q: 5, r: -1 }, { q: 5, r: -1 }]]);
    expect(links({ '5,-1': 'Luna', '5,-2': 'Luna' }, ['Moon', 'Malkuth'])).toHaveLength(2);
  });

  it('does not touch Malkuth from the Supernals cell, nor from beside ring 5', () => {
    expect(links({ '5,0': 'Luna' }, ['Moon', 'Malkuth'])).toEqual([]);
    expect(links({ '4,0': 'Luna', '5,-1': 'Hermes' }, ['Moon', 'Malkuth'])).toEqual([]);
  });

  it('touches Malkuth where a Conduit run from the glyph stands on ring 5', () => {
    expect(links({ '3,0': 'Luna', '4,-1': 'Conduit', '5,-1': 'Conduit' }, ['Moon', 'Malkuth'])).toEqual([[{ q: 3, r: 0 }, { q: 5, r: -1 }]]);
    expect(links({ '3,0': 'Luna', '4,-1': 'Conduit' }, ['Moon', 'Malkuth'])).toEqual([]);
  });

  it('touches Kether, the Heart, from beside it only', () => {
    expect(links({ '1,0': 'Hermes', '2,0': 'Hermes' }, ['Kether', 'Mercury'])).toEqual([[{ q: 0, r: 0 }, { q: 1, r: 0 }]]);
  });

  it('joins Kether to Chokmah, for Aleph, by a run of Conduits across the rings, and nothing else', () => {
    const run = { '1,0': 'Conduit', '2,0': 'Conduit', '3,0': 'Conduit', '4,0': 'Conduit' } as const;
    expect(links(run, ['Kether', 'Chokmah'])).toEqual([[{ q: 0, r: 0 }, { q: 5, r: 0 }]]);
    expect(links({ ...run, '2,0': 'Hermes' }, ['Kether', 'Chokmah'])).toEqual([]);
  });
});
