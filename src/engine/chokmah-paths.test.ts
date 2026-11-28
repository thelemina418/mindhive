import { describe, expect, it } from 'vitest';
import { grimoireEntries, hiveRates, PATHS, reveal, stoneRate, type GameState, type Variety } from './engine';
import { afterSaturn, laid } from './spirit.test-helper';

/** Citrinitas with the Abyss crossed: Rubedo. */
const rubedo = (): GameState => ({ ...afterSaturn(), abyssCrossed: true });

/** `layout` laid in `s` (Rubedo by default), the hive's Supernals cell on 5,0, a ring-5 cell outward of 4,0. */
const atTheRim = (layout: Record<string, Variety>, s: GameState = rubedo()): GameState => {
  const laidOut = laid(layout, s);
  return { ...laidOut, hive: { ...laidOut.hive, sanctums: { ...laidOut.hive.sanctums, Supernals: '5,0' } } };
};

/** The same state with no Supernals cell: no Chokmah anywhere. */
const noSupernals = (s: GameState): GameState => {
  const { Supernals: _, ...sanctums } = s.hive.sanctums;
  return { ...s, hive: { ...s.hive, sanctums } };
};

const active = (s: GameState) => hiveRates(s).paths.map((p) => p.path);
const strength = (s: GameState, path: string) => hiveRates(s).paths.find((p) => p.path === path)?.strength;
const ratio = (a: GameState, b: GameState) => hiveRates(a).honey.div(hiveRates(b).honey).toNumber();

/** Hermes on rings 3 and 4 and on the Supernals cell, joining ring 2 to it. */
const SPINE = { '3,0': 'Hermes', '4,0': 'Hermes', '5,0': 'Hermes' } as const;

describe('the four Chokmah paths', () => {
  it('follow the Golden Dawn attributions, each with the Supernals cell as one end, its letter and trump', () => {
    expect([PATHS.Aleph.ends, PATHS.Aleph.letter, PATHS.Aleph.trump]).toEqual([['Kether', 'Chokmah'], 'א', 'Fool']);
    expect([PATHS.Daleth.ends, PATHS.Daleth.letter, PATHS.Daleth.trump]).toEqual([['Chokmah', 'Saturn'], 'ד', 'Empress']);
    expect([PATHS.Heh.ends, PATHS.Heh.letter, PATHS.Heh.trump]).toEqual([['Chokmah', 'Sun'], 'ה', 'Emperor']);
    expect([PATHS.Vav.ends, PATHS.Vav.letter, PATHS.Vav.trump]).toEqual([['Chokmah', 'Jupiter'], 'ו', 'Hierophant']);
  });

  for (const [path, glyph] of [['Daleth', 'Kronos'], ['Heh', 'Sol'], ['Vav', 'Zeus']] as const) {
    it(`${path} is active in Rubedo while a glyph on the Supernals cell is in a chain with ${glyph}, at strength 1`, () => {
      expect(strength(atTheRim({ '2,0': glyph, ...SPINE }), path)).toBe(1);
    });

    it(`${path} is not active while the Supernals cell is empty`, () => {
      expect(active(atTheRim({ '2,0': glyph, '3,0': 'Hermes', '4,0': 'Hermes' }))).not.toContain(path);
    });

    it(`${path} is not active while ${glyph} is in another chain`, () => {
      expect(active(atTheRim({ '2,0': glyph, '4,0': 'Hermes', '5,0': 'Hermes' }))).not.toContain(path);
    });

    it(`${path} is absent before Rubedo`, () => {
      expect(active(atTheRim({ '2,0': glyph, ...SPINE }, afterSaturn()))).not.toContain(path);
    });
  }

  it('Aleph is active while the chain that borders the Heart reaches a glyph on the Supernals cell', () => {
    expect(strength(atTheRim({ '1,0': 'Hermes', '2,0': 'Hermes', ...SPINE }), 'Aleph')).toBe(1);
    expect(active(atTheRim({ '2,0': 'Hermes', ...SPINE }))).not.toContain('Aleph');
    expect(active(atTheRim({ '1,0': 'Hermes', '2,0': 'Hermes', '3,0': 'Hermes', '4,0': 'Hermes' }))).not.toContain('Aleph');
    expect(active(atTheRim({ '1,0': 'Hermes', '2,0': 'Hermes', ...SPINE }, afterSaturn()))).not.toContain('Aleph');
  });

  it('scales by strength: two ☉ glyphs with the Supernals glyph make Heh 1 + 0.5·ln 2', () => {
    expect(strength(atTheRim({ '2,0': 'Sol', '2,1': 'Sol', ...SPINE }), 'Heh')).toBeCloseTo(1 + 0.5 * Math.log(2), 9);
  });

  it('draws each link from the Supernals cell to the glyph', () => {
    const heh = hiveRates(atTheRim({ '2,0': 'Sol', ...SPINE })).paths.find((p) => p.path === 'Heh');
    expect(heh?.links).toEqual([[{ q: 5, r: 0 }, { q: 2, r: 0 }]]);
    const aleph = hiveRates(atTheRim({ '1,0': 'Hermes', '2,0': 'Hermes', ...SPINE })).paths.find((p) => p.path === 'Aleph');
    expect(aleph?.links).toEqual([[{ q: 0, r: 0 }, { q: 5, r: 0 }]]);
  });
});

describe('Aleph (Heart–Supernals): the Stone fills +25%, × strength', () => {
  // Shemesh beside the Heart sends Sol's qi into it as Spirit; the spine joins its chain to the Supernals glyph.
  const layout = { '1,0': 'Shemesh', '2,0': 'Sol', ...SPINE } as const;

  it('raises the Stone’s fill rate by a quarter', () => {
    const before = stoneRate(noSupernals(atTheRim(layout)));
    expect(before.gt(0)).toBe(true);
    expect(stoneRate(atTheRim(layout)).div(before).toNumber()).toBeCloseTo(1.25 * (1 + 0.2 * (1 + 0.5 * Math.log(2))), 9);
  });

  it('makes no honey: the Spirit it adds goes into the Stone', () => {
    // Heh is active too (☉ beside the Supernals glyph), and raises only emission; Aleph adds nothing to honey.
    const with_ = hiveRates(atTheRim(layout));
    const without = hiveRates(noSupernals(atTheRim(layout)));
    expect(with_.honey.eq(0) && without.honey.eq(0)).toBe(true);
    expect(stoneRate(atTheRim(layout)).div(with_.spirit).toNumber()).toBeCloseTo(1.25, 9);
  });

  it('fills nothing before Rubedo', () => {
    expect(stoneRate(atTheRim(layout, afterSaturn())).eq(0)).toBe(true);
  });
});

describe('Daleth (Supernals–♄): a crystal’s factor +0.25 per further crystal, × strength', () => {
  // Sol on ring 2 routes through Kronos beside the Heart; both cells are crystals.
  const layout = { '1,0': 'Kronos', '2,0': 'Sol', ...SPINE } as const;
  const crystalled = (s: GameState, ...keys: string[]): GameState => ({ ...s, hive: { ...s.hive, crystals: keys } });
  /** Heh, active beside it, raises emission ×1.2. */
  const heh = 1.2;
  /** Zain (♄–☉) is active in both arcs, so a crystal's factor is 1.5 + 0.5 × its strength before Daleth. */
  const zain = (strength: number) => 1.5 + 0.5 * strength;

  it('raises a route’s crystal factor by 0.25 with two crystals on it', () => {
    const s = crystalled(atTheRim(layout), '1,0', '2,0');
    expect(ratio(s, noSupernals(s))).toBeCloseTo(heh * ((zain(1) + 0.25) / zain(1)), 9);
  });

  it('leaves a route with one crystal as it was, but for Heh', () => {
    const s = crystalled(atTheRim(layout), '1,0');
    expect(ratio(s, noSupernals(s))).toBeCloseTo(heh, 9);
  });

  it('scales by strength', () => {
    const two = crystalled(atTheRim({ ...layout, '2,1': 'Kronos' }), '1,0', '2,0');
    const s = 1 + 0.5 * Math.log(2);
    expect(strength(two, 'Daleth')).toBeCloseTo(s, 9);
    expect(ratio(two, noSupernals(two))).toBeCloseTo(heh * ((zain(s) + 0.25 * s) / zain(s)), 9);
  });
});

describe('Heh (Supernals–☉): sources emit +20%, × strength', () => {
  const layout = { '1,0': 'Hermes', '2,0': 'Sol', ...SPINE } as const;

  it('raises every source’s emission by a fifth, and honey with it', () => {
    expect(ratio(atTheRim(layout), noSupernals(atTheRim(layout)))).toBeCloseTo(1.2, 9);
  });

  it('scales by strength', () => {
    const two = atTheRim({ ...layout, '2,1': 'Sol' });
    expect(ratio(two, noSupernals(two))).toBeCloseTo(1 + 0.2 * (1 + 0.5 * Math.log(2)), 9);
  });
});

describe('Vav (Supernals–♃): Zeus’s factor +0.25, × strength', () => {
  // Sol routes through Zeus beside the Heart; Heh is active beside it, ×1.2.
  const layout = { '1,0': 'Zeus', '2,0': 'Sol', ...SPINE } as const;

  it('raises Zeus’s factor from 1.5 to 1.75, once per route', () => {
    expect(hiveRates(atTheRim(layout)).spirit.eq(0)).toBe(true);
    expect(ratio(atTheRim(layout), noSupernals(atTheRim(layout)))).toBeCloseTo(1.2 * (1.75 / 1.5), 9);
  });

  it('leaves a route that passes no Zeus as it was, but for Heh', () => {
    // Zeus beside the spine, not beside Sol's route.
    const apart = atTheRim({ '1,0': 'Hermes', '2,0': 'Sol', '4,-1': 'Zeus', ...SPINE });
    expect(active(apart)).toContain('Vav');
    expect(ratio(apart, noSupernals(apart))).toBeCloseTo(1.2, 9);
  });
});

describe('the Chokmah paths’ Grimoire entries', () => {
  const appeared = (s: GameState) => grimoireEntries(reveal(s)).map((e) => e.concept);

  for (const [path, layout] of [
    ['Aleph', { '1,0': 'Hermes', '2,0': 'Hermes' }],
    ['Daleth', { '2,0': 'Kronos' }],
    ['Heh', { '2,0': 'Sol' }],
    ['Vav', { '2,0': 'Zeus' }],
  ] as const) {
    it(`${path}’s entry appears when ${path} is first active, and not before`, () => {
      expect(appeared(atTheRim({ ...layout, ...SPINE }, afterSaturn()))).not.toContain(path);
      expect(appeared(atTheRim({ ...layout, '3,0': 'Hermes', '4,0': 'Hermes' }))).not.toContain(path);
      expect(appeared(atTheRim({ ...layout, ...SPINE }))).toContain(path);
    });
  }
});
