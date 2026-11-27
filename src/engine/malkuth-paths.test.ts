import { describe, expect, it } from 'vitest';
import { cellsWithin, grimoireEntries, hiveRates, keyOf, PATHS, reveal, type CellKey, type GameState, type Hex, type Variety } from './engine';
import { D } from './num';
import { afterSaturn, laid } from './spirit.test-helper';

/**
 * A radius-5 hive with every cell sealed (resistance 1 000, no lock, no
 * sanctum) but the Heart and the cells `layout` names, so every drain and
 * diversion here is known from the layout. In Rubedo when `crossed`, else
 * Citrinitas. `supernals` is the hive's Supernals cell, none by default.
 */
function rim(layout: Record<CellKey, Variety>, { crossed = true, target = null, supernals }: { crossed?: boolean; target?: Hex | null; supernals?: CellKey } = {}): GameState {
  const s = laid(layout, { ...afterSaturn(), abyssCrossed: crossed });
  const cells: Record<CellKey, GameState['hive']['cells'][CellKey]> = {};
  for (const c of cellsWithin(5)) {
    const k = keyOf(c);
    cells[k] = k === '0,0' ? { kind: 'heart' } : k in layout ? { kind: 'open' } : { kind: 'sealed', sanctum: null, resistance: D(1000), lock: null };
  }
  return { ...s, hive: { ...s.hive, maxRadius: 5, cells, target, sanctums: supernals ? { Supernals: supernals } : {} } };
}

const active = (s: GameState) => hiveRates(s).paths.map((p) => p.path);
const strength = (s: GameState, path: string) => hiveRates(s).paths.find((p) => p.path === path)?.strength;
const LN2 = 1 + 0.5 * Math.log(2);

describe('the three Malkuth paths', () => {
  it('follow the Golden Dawn attributions, each with ring 5 as one end, its letter and trump', () => {
    expect([PATHS.Tav.ends, PATHS.Tav.letter, PATHS.Tav.trump, PATHS.Tav.from]).toEqual([['Moon', 'Malkuth'], 'ת', 'Universe', 'Rubedo']);
    expect([PATHS.Shin.ends, PATHS.Shin.letter, PATHS.Shin.trump, PATHS.Shin.from]).toEqual([['Mercury', 'Malkuth'], 'ש', 'Judgement', 'Rubedo']);
    expect([PATHS.Qoph.ends, PATHS.Qoph.letter, PATHS.Qoph.trump, PATHS.Qoph.from]).toEqual([['Venus', 'Malkuth'], 'ק', 'Moon', 'Rubedo']);
  });

  // MERGE (#57): with the four Chokmah paths (Aleph, Daleth, Heh, Vav) this is 22, all of the Tree.
  it('complete the Tree but for the Chokmah paths: 18 of the 22 exist', () => {
    expect(Object.keys(PATHS)).toHaveLength(18);
  });

  for (const [path, glyph] of [['Tav', 'Luna'], ['Shin', 'Hermes'], ['Qoph', 'Aphrodite']] as const) {
    // The planet's glyph on ring 4, a Sol beside it on ring 5, a chain of Kronos to the Heart.
    const chain = { '1,0': 'Kronos', '2,0': 'Kronos', '3,0': 'Kronos', '4,0': glyph } as const;

    it(`${path} is active in Rubedo with a glyph on ring 5 linked to ${glyph}, at strength 1`, () => {
      expect(strength(rim({ ...chain, '5,0': 'Sol' }), path)).toBe(1);
    });

    it(`${path} is inactive with no glyph on ring 5`, () => {
      expect(active(rim(chain))).not.toContain(path);
    });

    it(`${path} is inactive when its only ring-5 glyph is on the Supernals cell`, () => {
      expect(active(rim({ ...chain, '5,0': 'Sol' }, { supernals: '5,0' }))).not.toContain(path);
    });

    it(`${path} is inactive with ${glyph} alone on ring 5: a cell is never paired with itself`, () => {
      expect(active(rim({ '1,0': 'Kronos', '2,0': 'Kronos', '3,0': 'Kronos', '4,0': 'Kronos', '5,0': glyph }))).not.toContain(path);
    });

    it(`${path} is inactive while the ring-5 glyph lies in another chain`, () => {
      // 5,-5 is on ring 5, far from the chain.
      expect(active(rim({ ...chain, '5,-5': 'Sol' }))).not.toContain(path);
    });

    it(`${path} is absent before Rubedo`, () => {
      expect(active(rim({ ...chain, '5,0': 'Sol' }, { crossed: false }))).not.toContain(path);
    });

    it(`${path} scales by strength: two glyphs on ring 5 make 1 + 0.5·ln 2`, () => {
      expect(strength(rim({ ...chain, '5,0': 'Sol', '5,-1': 'Kronos' }), path)).toBeCloseTo(LN2, 9);
    });
  }

  it('counts each pair of cells once, when both stand for both ends', () => {
    // Two Lunas, both on ring 5: one pair, so strength 1.
    expect(strength(rim({ '1,0': 'Kronos', '2,0': 'Kronos', '3,0': 'Kronos', '4,0': 'Kronos', '5,0': 'Luna', '5,-1': 'Luna' }), 'Tav')).toBe(1);
  });
});

describe('Tav (☽–ring 5): Tide fixed +50%, × strength', () => {
  // Sol on ring 5 routes through Luna, who fixes Salt's share as Tide.
  const layout = { '5,0': 'Sol', '4,0': 'Luna', '3,0': 'Kronos', '2,0': 'Kronos', '1,0': 'Kronos' } as const;

  it('fixes half as much Tide again at strength 1, and takes no more qi from the route', () => {
    const before = hiveRates(rim(layout, { crossed: false }));
    const after = hiveRates(rim(layout));
    expect(before.tide.gt(0)).toBe(true);
    expect(after.tide.div(before.tide).toNumber()).toBeCloseTo(1.5, 9);
    expect(after.byCell['4,0']!.fixed.div(before.byCell['4,0']!.fixed).toNumber()).toBeCloseTo(1.5, 9);
    expect(after.honey.div(before.honey).toNumber()).toBeCloseTo(1, 9);
  });

  it('scales by strength', () => {
    const two = { ...layout, '5,-1': 'Kronos' } as const;
    const ratio = hiveRates(rim(two)).tide.div(hiveRates(rim(two, { crossed: false })).tide).toNumber();
    expect(ratio).toBeCloseTo(1 + 0.5 * LN2, 9);
  });
});

describe('Shin (☿–ring 5): qi diverted into ring 5 counts +25%, × strength', () => {
  // Sol on ring 5 routes through one Hermes; the target borders Sol.
  const layout = { '5,0': 'Sol', '4,0': 'Hermes', '3,0': 'Kronos', '2,0': 'Kronos', '1,0': 'Kronos' } as const;
  const diverted = (target: Hex, crossed: boolean, more: Record<CellKey, Variety> = {}) =>
    hiveRates(rim({ ...layout, ...more }, { crossed, target })).diversion[keyOf(target)]!;

  it('counts the qi diverted into a ring-5 target ×1.25 at strength 1, and honey is the same', () => {
    const at: Hex = { q: 5, r: -1 };
    expect(diverted(at, true).div(diverted(at, false)).toNumber()).toBeCloseTo(1.25, 9);
    const honey = (crossed: boolean) => hiveRates(rim(layout, { crossed, target: at })).honey;
    expect(honey(true).div(honey(false)).toNumber()).toBeCloseTo(1, 9);
  });

  it('leaves a target inside ring 5 alone', () => {
    const inner: Hex = { q: 4, r: -1 };
    expect(diverted(inner, true).div(diverted(inner, false)).toNumber()).toBeCloseTo(1, 9);
  });

  it('scales by strength', () => {
    const at: Hex = { q: 5, r: -1 };
    // A second glyph on ring 5, beside Hermes but not the target.
    const more = { '4,1': 'Kronos' } as const;
    expect(diverted(at, true, more).div(diverted(at, false, more)).toNumber()).toBeCloseTo(1 + 0.25 * LN2, 9);
  });
});

describe('Qoph (♀–ring 5): qi leaving a ring-5 glyph is drained 50% less, × strength', () => {
  // Sol on ring 5, its two sealed ring-5 neighbours draining it 5% each, routes through Aphrodite.
  const layout = { '5,0': 'Sol', '4,0': 'Aphrodite', '3,0': 'Kronos', '2,0': 'Kronos', '1,0': 'Kronos' } as const;
  const drain = (k: CellKey, crossed: boolean, more: Record<CellKey, Variety> = {}) => hiveRates(rim({ ...layout, ...more }, { crossed })).byCell[k]!.drain;

  it('halves the drain of a ring-5 glyph at strength 1', () => {
    expect(drain('5,0', false)).toBeCloseTo(0.1, 9);
    expect(drain('5,0', true)).toBeCloseTo(0.05, 9);
  });

  it('so the route makes more honey by exactly the qi it no longer loses', () => {
    const honey = (crossed: boolean) => hiveRates(rim(layout, { crossed })).honey;
    expect(honey(true).div(honey(false)).toNumber()).toBeCloseTo(0.95 / 0.9, 9);
  });

  it('leaves a glyph inside ring 5 as it was', () => {
    expect(drain('4,0', true)).toBe(drain('4,0', false));
  });

  it('scales by strength', () => {
    const more = { '4,1': 'Kronos' } as const;
    expect(drain('5,0', true, more)).toBeCloseTo(drain('5,0', false, more) * (1 - 0.5 * LN2), 9);
  });
});

describe('the Malkuth paths’ Grimoire entries', () => {
  const appeared = (s: GameState) => grimoireEntries(reveal(s)).map((e) => e.concept);

  for (const [path, glyph] of [['Tav', 'Luna'], ['Shin', 'Hermes'], ['Qoph', 'Aphrodite']] as const) {
    it(`${path}’s entry appears when ${path} is first active, and not before`, () => {
      const chain = { '1,0': 'Kronos', '2,0': 'Kronos', '3,0': 'Kronos', '4,0': glyph } as const;
      expect(appeared(rim({ ...chain, '5,0': 'Sol' }, { crossed: false }))).not.toContain(path);
      expect(appeared(rim(chain))).not.toContain(path);
      expect(appeared(rim({ ...chain, '5,0': 'Sol' }))).toContain(path);
    });
  }
});
