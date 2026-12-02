import { describe, expect, it } from 'vitest';
import {
  advance,
  cellsWithin,
  hiveRates,
  initialState,
  keyOf,
  PATHS,
  type CellKey,
  type GameState,
  type Hex,
  type Planet,
  type Variety,
} from './engine';
import { D, type Num } from './num';
import { CATALOGUE, type Element } from './catalogue';
import { startFocus } from './focus.test-helper';

/** Ring 1, east of the Heart. */
const A: Hex = { q: 1, r: 0 };
/** Ring 2, east of A. */
const B: Hex = { q: 2, r: 0 };

/** Equal to within float rounding. */
const near = (a: Num | undefined, b: number): boolean => a !== undefined && Math.abs(a.toNumber() - b) < 1e-9;

interface Layout {
  /** The glyph on each cell; each cell named is opened. */
  readonly glyphs: Readonly<Record<CellKey, Variety>>;
  /** Cells opened empty, so a layout drains as another that has a glyph there. */
  readonly open?: readonly Hex[];
  /** The target, if any. */
  readonly target?: Hex;
  /** Each qliphah's lock, where it has one. */
  readonly locks?: Readonly<Record<CellKey, Element>>;
  /** The qi already absorbed by a qliphah. */
  readonly absorbed?: Readonly<Record<CellKey, Num>>;
  /** Albedo (one swarm, the default) or Nigredo, whose conquests pick no target. */
  readonly swarms?: number;
}

const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];

/**
 * A radius-3 hive with every cell sealed (resistance 1 000, no lock, no
 * sanctum) but the Heart and the cells `glyphs` names, laid out by editing
 * only the hive, so every drain and diversion here is known from the layout.
 */
function layout({ glyphs, open = [], target, locks = {}, absorbed = {}, swarms = 1 }: Layout): GameState {
  const s = initialState();
  const opened = new Set([...Object.keys(glyphs), ...open.map(keyOf)]);
  const cells: Record<CellKey, GameState['hive']['cells'][CellKey]> = {};
  for (const c of cellsWithin(3)) {
    const k = keyOf(c);
    cells[k] = k === keyOf({ q: 0, r: 0 })
      ? { kind: 'heart' }
      : opened.has(k)
        ? { kind: 'open' }
        : { kind: 'sealed', sanctum: null, resistance: D(1000), lock: locks[k] ?? null };
  }
  const contents = Object.fromEntries(
    Object.entries(glyphs).map(([k, v]) => [k, { kind: 'glyph', planet: CATALOGUE[v].planet, variety: v }]),
  ) as GameState['hive']['contents'];
  return {
    ...s,
    swarms,
    unsealed: ALL,
    absorbed,
    hive: { ...s.hive, maxRadius: 3, cells, contents, target: target ?? null, sanctums: {} },
  };
}

const at = (...pairs: [Hex, Variety][]): Record<CellKey, Variety> =>
  Object.fromEntries(pairs.map(([c, v]) => [keyOf(c), v]));
const names = (s: GameState) => hiveRates(s).paths.map((p) => p.path);

describe('the five Albedo paths', () => {
  const pairs: [string, Variety, Variety][] = [
    ['Teth', 'Zeus', 'Ares'],
    ['Lamed', 'Ares', 'Sol'],
    ['Yod', 'Zeus', 'Sol'],
    ['Kaph', 'Zeus', 'Aphrodite'],
    ['Mem', 'Ares', 'Hermes'],
  ];

  for (const [path, a, b] of pairs) {
    it(`${path} is active while ${a} and ${b} share a component, at strength 1 for one link`, () => {
      const both = hiveRates(layout({ glyphs: at([A, a], [B, b]) })).paths;
      expect(both.map((p) => [p.path, p.strength])).toEqual([[path, 1]]);
      expect(names(layout({ glyphs: at([A, a]) }))).toEqual([]);
      expect(names(layout({ glyphs: at([B, b]) }))).toEqual([]);
    });
  }

  it('follows the Golden Dawn attributions, each with its letter and trump', () => {
    const table = Object.fromEntries(
      (['Teth', 'Lamed', 'Yod', 'Kaph', 'Mem'] as const).map((p) => [p, [PATHS[p].ends, PATHS[p].letter, PATHS[p].trump]]),
    );
    expect(table).toEqual({
      Teth: [['Jupiter', 'Mars'], 'ט', 'Strength'],
      Lamed: [['Mars', 'Sun'], 'ל', 'Justice'],
      Yod: [['Jupiter', 'Sun'], 'י', 'Hermit'],
      Kaph: [['Jupiter', 'Venus'], 'כ', 'Wheel of Fortune'],
      Mem: [['Mars', 'Mercury'], 'מ', 'Hanged Man'],
    });
  });
});


describe('Yod (♃–☉): sources emit +10% per ring from the Heart, × strength', () => {
  /** Ring 2, beside A but not B. */
  const NE_OF_A: Hex = { q: 2, r: -1 };
  /** Honey/s with B and NE_OF_A open whether or not a glyph is on them, so every layout drains alike. */
  const honey = (glyphs: Record<CellKey, Variety>) => hiveRates(layout({ glyphs, open: [B, NE_OF_A] })).honey;
  /** Ring 3, east of B. */
  const C: Hex = { q: 3, r: 0 };

  it('a ring-1 Sol beside Zeus emits ×1.1, on top of Zeus’s ×1.5', () => {
    // Sol on A routes alone to the Heart; Zeus on B borders A, so the route takes ×1.5 as well.
    const ratio = honey(at([A, 'Sol'], [B, 'Zeus'])).div(honey(at([A, 'Sol'])));
    expect(near(ratio, 1.65)).toBe(true);
  });

  it('a ring-2 Sol emits ×1.2 and a ring-3 Sol ×1.3, against Ares in Zeus’s place', () => {
    // Ares passes qi unchanged and, with no target, Lamed changes nothing: only Zeus's ×1.5 and Yod differ.
    expect(near(honey(at([B, 'Sol'], [A, 'Zeus'])).div(honey(at([B, 'Sol'], [A, 'Ares']))), 1.5 * 1.2)).toBe(true);
    // On ring 3, Zeus on 3,-1 borders Sol on C, and B on its route.
    const ZEUS_BY_C: Hex = { q: 3, r: -1 };
    expect(near(honey(at([C, 'Sol'], [B, 'Ares'], [A, 'Ares'], [ZEUS_BY_C, 'Zeus'])).div(honey(at([C, 'Sol'], [B, 'Ares'], [A, 'Ares'], [ZEUS_BY_C, 'Ares']))), 1.5 * 1.3)).toBe(true);
  });

  it('scales with strength: two Zeuses make 1 + 0.1 × 1.3466 on a ring-1 Sol', () => {
    // Both Zeuses border A; the route still takes ×1.5 once (ADR 0004).
    const ratio = honey(at([A, 'Sol'], [B, 'Zeus'], [NE_OF_A, 'Zeus'])).div(honey(at([A, 'Sol'])));
    expect(near(ratio, 1.5 * (1 + 0.1 * (1 + 0.5 * Math.log(2))))).toBe(true);
  });
});

describe('Kaph (♃–♀): qliphoth in the outer ring drain 50% less, × strength', () => {
  /** Ring 1, beside A and not B: Zeus or Ares here joins the component without touching B's drain. */
  const NW_OF_A: Hex = { q: 1, r: -1 };
  /** Ring 1, beside A and not B. */
  const SW_OF_A: Hex = { q: 0, r: 1 };
  /** B's drain with Sol on B, Aphrodite on A, and `more`. B borders two ring-2 and three ring-3 qliphoth. */
  const drainOnB = (...more: [Hex, Variety][]) =>
    hiveRates(layout({ glyphs: at([B, 'Sol'], [A, 'Aphrodite'], ...more), open: [SW_OF_A] })).byCell[keyOf(B)]!.drain;

  it('without Kaph, B is drained 5% for each of its five sealed neighbours', () => {
    expect(drainOnB([NW_OF_A, 'Ares'])).toBeCloseTo(0.25, 9);
  });

  it('with Kaph at strength 1, each ring-3 qliphah drains 2.5%: 10% + 7.5%', () => {
    expect(drainOnB([NW_OF_A, 'Zeus'])).toBeCloseTo(0.175, 9);
  });

  it('scales with strength: two ♀ leave each ring-3 qliphah 5% × (1 − 0.5 × 1.3466)', () => {
    // The second ♀ on 0,-1 borders Zeus, and not B.
    expect(drainOnB([NW_OF_A, 'Zeus'], [{ q: 0, r: -1 }, 'Aphrodite'])).toBeCloseTo(0.1 + 0.15 * (1 - 0.5 * (1 + 0.5 * Math.log(2))), 9);
  });

  it('leaves the qliphoth inside the outer ring draining as before', () => {
    // A is in ring 1: every qliphah beside it lies in ring 1 or 2.
    const drainOnA = (v: Variety) =>
      hiveRates(layout({ glyphs: at([B, 'Sol'], [A, 'Aphrodite'], [NW_OF_A, v]), open: [SW_OF_A] })).byCell[keyOf(A)]!.drain;
    expect(drainOnA('Zeus')).toBeCloseTo(drainOnA('Ares'), 9);
  });
});

describe('Teth (♃–♂): qi diverted into the outer ring counts +50% against resistance, × strength', () => {
  /** West of the Heart, a component apart from Sol on B and Aphrodite on A: where the Teth glyphs go. */
  const W: Hex = { q: -1, r: 0 };
  const W2: Hex = { q: -2, r: 0 };
  const W2_SOUTH: Hex = { q: -2, r: 1 };
  /** A ring-3 qliphah bordering B only. */
  const OUTER: Hex = { q: 3, r: -1 };
  /** A ring-2 qliphah bordering B (and A). */
  const INNER: Hex = { q: 2, r: -1 };
  /** Sol on B diverting into `target`, its qi carried by Aphrodite on A, and `west` laid out apart. */
  const rates = (target: Hex, ...west: [Hex, Variety][]) =>
    hiveRates(layout({ glyphs: at([B, 'Sol'], [A, 'Aphrodite'], ...west), target }));

  it('with Teth at strength 1, the ring-3 target counts ×1.5 what it would with Ares in Zeus’s place, and honey is the same', () => {
    const teth = rates(OUTER, [W, 'Zeus'], [W2, 'Ares']);
    const plain = rates(OUTER, [W, 'Ares'], [W2, 'Ares']);
    expect(teth.paths.map((p) => p.path)).toEqual(['Nun', 'Teth']); // Nun has no stranded source to act on
    expect(near(teth.diversion[keyOf(OUTER)]!.div(plain.diversion[keyOf(OUTER)]!), 1.5)).toBe(true);
    expect(near(teth.honey, plain.honey.toNumber())).toBe(true);
    expect(near(teth.forgone, plain.forgone.toNumber())).toBe(true);
  });

  it('leaves a target inside the outer ring alone', () => {
    const teth = rates(INNER, [W, 'Zeus'], [W2, 'Ares']);
    const plain = rates(INNER, [W, 'Ares'], [W2, 'Ares']);
    expect(near(teth.diversion[keyOf(INNER)]!, plain.diversion[keyOf(INNER)]!.toNumber())).toBe(true);
  });

  it('scales with strength: two ♂ count 1 + 0.5 × 1.3466', () => {
    const teth = rates(OUTER, [W, 'Zeus'], [W2, 'Ares'], [W2_SOUTH, 'Ares']);
    const plain = rates(OUTER, [W, 'Ares'], [W2, 'Ares'], [W2_SOUTH, 'Ares']);
    expect(near(teth.diversion[keyOf(OUTER)]!.div(plain.diversion[keyOf(OUTER)]!), 1 + 0.5 * (1 + 0.5 * Math.log(2)))).toBe(true);
  });
});

describe('Lamed (♂–☉): element-locked qliphoth take qi of another tint at 25%, × strength', () => {
  /** A ring-1 qliphah bordering A, not B. */
  const LOCKED: Hex = { q: 1, r: -1 };
  /** Ring 1, beside A, off the route of Sol on A. */
  const SW_OF_A: Hex = { q: 0, r: 1 };
  /** Sol on A diverting raw qi into LOCKED, locked to `lock`, with `more` off the route. */
  const rates = (lock: Element | null, ...more: [Hex, Variety][]) =>
    hiveRates(layout({ glyphs: at([A, 'Sol'], ...more), target: LOCKED, locks: lock ? { [keyOf(LOCKED)]: lock } : {} }));

  it('without Lamed, a Water-locked qliphah takes none of Sol’s raw qi', () => {
    // Luna off the route changes no rate in focus; Samekh acts only on a breather's release.
    expect(near(rates('Water', [SW_OF_A, 'Luna']).diversion[keyOf(LOCKED)], 0)).toBe(true);
  });

  it('with Lamed at strength 1, it counts 25% of the qi it takes, and the route loses that qi in full', () => {
    const lamed = rates('Water', [SW_OF_A, 'Ares']);
    const unlocked = rates(null, [SW_OF_A, 'Ares']);
    expect(lamed.paths.map((p) => p.path)).toEqual(['Lamed']);
    expect(near(lamed.diversion[keyOf(LOCKED)]!.div(unlocked.diversion[keyOf(LOCKED)]!), 0.25)).toBe(true);
    expect(near(lamed.honey, unlocked.honey.toNumber())).toBe(true);
    expect(near(lamed.forgone, unlocked.forgone.toNumber())).toBe(true);
  });

  it('scales with strength: two ♂ count 25% × 1.3466', () => {
    // The second ♂ on 1,1, beside A and off its route.
    const lamed = rates('Water', [SW_OF_A, 'Ares'], [{ q: 1, r: 1 }, 'Ares']);
    const unlocked = rates(null, [SW_OF_A, 'Ares'], [{ q: 1, r: 1 }, 'Ares']);
    expect(near(lamed.diversion[keyOf(LOCKED)]!.div(unlocked.diversion[keyOf(LOCKED)]!), 0.25 * (1 + 0.5 * Math.log(2)))).toBe(true);
  });

  it('leaves qi of the lock’s own element taken in full', () => {
    // Ares on A, with Sol on B, makes Lamed and tints the qi leaving A Fire, which a Fire lock takes in full.
    const glyphs = at([B, 'Sol'], [A, 'Ares']);
    const fire = hiveRates(layout({ glyphs, target: LOCKED, locks: { [keyOf(LOCKED)]: 'Fire' } }));
    const unlocked = hiveRates(layout({ glyphs, target: LOCKED }));
    expect(fire.paths.map((p) => p.path)).toEqual(['Lamed']);
    expect(near(fire.diversion[keyOf(LOCKED)], unlocked.diversion[keyOf(LOCKED)]!.toNumber())).toBe(true);
  });
});

describe('Mem (♂–☿): a conquest weakens each qliphah beside it by 10% of its resistance, × strength', () => {
  /** A ring-1 qliphah bordering A, one qi short of conquered; beside it (2,-1), (2,-2), (1,-2) and (0,-1) are qliphoth. */
  const TARGET: Hex = { q: 1, r: -1 };
  const BESIDE = [{ q: 2, r: -1 }, { q: 2, r: -2 }, { q: 1, r: -2 }, { q: 0, r: -1 }].map(keyOf);
  /** West of the Heart, a component apart from Sol on A: where the Mem glyphs go. */
  const W: Hex = { q: -1, r: 0 };
  const W2: Hex = { q: -2, r: 0 };
  const W_SOUTH: Hex = { q: -2, r: 1 };
  /**
   * The absorbed qi once Sol on A has conquered TARGET, with `west` laid out
   * apart. Every other qliphah is Earth-locked, which no glyph here tints, so
   * no target is picked after the conquest.
   */
  const afterConquest = (absorbed: Record<CellKey, Num>, ...west: [Hex, Variety][]) => {
    const locks = Object.fromEntries(cellsWithin(3).map(keyOf).filter((k) => k !== keyOf(TARGET)).map((k) => [k, 'Earth' as const]));
    const s = layout({ glyphs: at([A, 'Sol'], ...west), target: TARGET, locks, absorbed: { [keyOf(TARGET)]: D(999), ...absorbed }, swarms: 0 });
    const after = advance(startFocus(s, 0, 90), 60, 'focus');
    expect(after.hive.conquered).toContain(keyOf(TARGET));
    return Object.fromEntries(Object.entries(after.absorbed).map(([k, n]) => [k, n.toNumber()]));
  };

  it('without Mem, the qliphoth beside a conquest absorb nothing', () => {
    expect(afterConquest({}, [W, 'Ares'], [W2, 'Luna'])).toEqual({});
  });

  it('with Mem at strength 1, each sealed cell beside the conquest counts 100 of its 1 000 absorbed', () => {
    const absorbed = afterConquest({}, [W, 'Ares'], [W2, 'Hermes']);
    expect(Object.keys(absorbed).sort()).toEqual([...BESIDE].sort());
    for (const k of BESIDE) expect(absorbed[k]).toBeCloseTo(100, 9);
  });

  it('scales with strength: two ☿ make 100 × 1.3466', () => {
    const absorbed = afterConquest({}, [W, 'Ares'], [W2, 'Hermes'], [W_SOUTH, 'Hermes']);
    for (const k of BESIDE) expect(absorbed[k]).toBeCloseTo(100 * (1 + 0.5 * Math.log(2)), 9);
  });

  it('adds to what a qliphah has absorbed already, never past its resistance', () => {
    const absorbed = afterConquest({ [BESIDE[0]!]: D(950), [BESIDE[1]!]: D(300) }, [W, 'Ares'], [W2, 'Hermes']);
    expect(absorbed[BESIDE[0]!]).toBe(1000);
    expect(absorbed[BESIDE[1]!]).toBeCloseTo(400, 9);
  });
});
