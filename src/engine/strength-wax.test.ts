import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { saved, savedMore } from './saved.test-helper';
import { advance, advanceTo, hiveFront, pushedOn, recoveryOn, strengthReadout, strikes, type GameState } from './engine';
import { D } from './num';
import { crafted, LILITH } from './ground.test-helper';

const MIN = 60_000;
/** A 150-minute session saved: 30 311 honey, enough for wax's first level. */
const RICH = 150;
const AT = RICH * MIN;

/** `state` with a wax level bought at `at`, the end of the saved session. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyLevel', kind: 'wax', at });

/** A hand-made front's state with `wax` levels held: a shape no play reaches, so its strength is set by hand too. */
const waxed = (s: GameState, wax: number): GameState => ({ ...s, strength: { ...s.strength, levels: { ...s.strength.levels, wax } } });

describe('buying a wax level (spec 05, Engine)', () => {
  it('pays 15 000 honey for the first level and raises wax to 1', () => {
    const s = saved(RICH);
    const bought = buy(s);
    expect(bought.strength.levels.wax).toBe(1);
    expect(s.honey.sub(bought.honey).toNumber()).toBe(15000);
  });
});

describe('a wax level in play (spec 05, Engine)', () => {
  it('quickens a front cell’s recovery ×1.5', () => {
    // No bees: 2,0 recovers 0.3/s, ×1.5 with a wax level, against 0.34805925/s of push (push.test.ts).
    const cells = { '2,0': { side: 'hive' as const, hold: D(99) } };
    expect(advance(crafted(cells, 0), 1, 'focus').map.cells['2,0']!.hold.toNumber()).toBeCloseTo(99 + 0.3 - 0.34805925, 6);
    expect(advance(waxed(crafted(cells, 0), 1), 1, 'focus').map.cells['2,0']!.hold.toNumber()).toBeCloseTo(99 + 0.45 - 0.34805925, 6);
  });

  it('makes a front cell holdable that wasn’t, so the soldiers strike it', () => {
    // 5 bees, 1 soldier: 2,0 as the hive's would recover 0.3 × (1 + 1/4/3) = 0.325/s against 0.348/s
    // of push. A wax level makes it 0.4875/s.
    const s = crafted({ '2,0': { hold: D(1) } }, 5);
    expect(Object.keys(strikes(s))).not.toContain('2,0');
    expect(Object.keys(strikes(waxed(s, 1)))).toContain('2,0');
  });

  it('multiplies with a fort on the fort’s cell and the held cells beside it', () => {
    // No bees: a fort on 1,0 makes 0.3/s 1.2/s, and a wax level 1.8/s. 1,0 is pushed by 2,-1 and 1,1 (0.0848925/s each).
    const cells = { '2,0': { side: 'hive' as const, hold: D(90) }, '1,0': { hold: D(50) } };
    const s = advance(waxed({ ...crafted(cells, 0), buildings: { '1,0': 'fort' as const } }, 1), 1, 'focus');
    expect(s.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(90 + 1.8 - 0.34805925, 6);
    expect(s.map.cells['1,0']!.hold.toNumber()).toBeCloseTo(50 + 1.8 - 2 * 0.0848925, 6);
  });
});

/** The least recovery per second on the hive's front cells. */
const least = (s: GameState): number => Math.min(...hiveFront(s).map((key) => recoveryOn(s, key)));

describe('the wax readout (spec 05, Engine)', () => {
  it('reads the next wax level: its price, its factor and the least recovery on the hive’s front before and after', () => {
    const s = saved(RICH);
    const wax = strengthReadout(s).kinds.find((k) => k.kind === 'wax')!;
    expect(wax).toMatchObject({ name: 'Wax', level: 0, effect: 'recovery', factor: 1.5, price: 15000, affordable: true });
    expect(wax.before).toBeCloseTo(least(s), 12);
    expect(wax.after).toBeCloseTo(wax.before * 1.5, 12);
  });

  it('gives as its after the recovery play then gives on the front cell that recovers least', () => {
    // A crafted front: 2,0 held short of full, so a played second shows its recovery (held cells in play stay full).
    const s = crafted({ '2,0': { side: 'hive' as const, hold: D(50) } }, 40);
    const next = strengthReadout(s).kinds.find((k) => k.kind === 'wax')!;
    const after = advance(waxed(s, 1), 1, 'focus');
    // No fort: every front cell recovers alike, so 2,0 is one that recovers least.
    expect(after.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(50 + next.after - pushedOn(LILITH, s.map.cells, '2,0'), 9);
  });
});

describe('brood and wax in tending (spec 05, Engine)', () => {
  it('leave levels, honey, the brood and the ground as they were through an hour of tending', () => {
    // Sessions of 150 and 80 minutes saved, 63 828 honey, cover both first levels (15 000 each).
    const s = acted(savedMore(saved(150), 80), { type: 'buyLevel', kind: 'brood', at: 230 * MIN }, { type: 'buyLevel', kind: 'wax', at: 230 * MIN });
    const later = advance(advanceTo(s, 290 * MIN), 3600, 'tending');
    expect(later.strength.levels).toEqual({ brood: 1, stingers: 0, wax: 1 });
    expect(later.honey.eq(s.honey)).toBe(true);
    expect(later.hive).toEqual(s.hive);
    expect(later.map).toEqual(s.map);
  });
});
