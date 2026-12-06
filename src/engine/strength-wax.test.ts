import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { saved } from './plan-edits.test-helper';
import { advance, advanceTo, hiveFront, pushedOn, recoveryOn, strengthReadout, strikes, type GameState } from './engine';
import { D } from './num';
import { crafted } from './ground.test-helper';

const MIN = 60_000;
/** A 90-minute session saved: 36 919 honey, enough for wax's first level. */
const RICH = 90;
const AT = RICH * MIN;

/** `state` with a wax level bought at `at`, the end of the saved session. */
const buy = (state: GameState, at = AT): GameState => acted(state, { type: 'buyLevel', kind: 'wax', at });

/** A hand-made front's state with `wax` levels held: a shape no play reaches, so its strength is set by hand too. */
const waxed = (s: GameState, wax: number): GameState => ({ ...s, strength: { ...s.strength, levels: { ...s.strength.levels, wax } } });

describe('buying a wax level (spec 05, Engine)', () => {
  it('pays 30 000 honey for the first level and raises wax to 1', () => {
    const s = saved(RICH);
    const bought = buy(s);
    expect(bought.strength.levels.wax).toBe(1);
    expect(s.honey.sub(bought.honey).toNumber()).toBe(30000);
  });
});

describe('a wax level in play (spec 05, Engine)', () => {
  it('quickens a front cell’s recovery ×1.5', () => {
    // No bees: 2,0 recovers 0.3/s, ×1.5 with a wax level, against 0.691797/s of push (push.test.ts).
    const cells = { '2,0': { side: 'hive' as const, hold: D(99) } };
    expect(advance(crafted(cells, 0), 1, 'focus').map.cells['2,0']!.hold.toNumber()).toBeCloseTo(99 + 0.3 - 0.691797, 6);
    expect(advance(waxed(crafted(cells, 0), 1), 1, 'focus').map.cells['2,0']!.hold.toNumber()).toBeCloseTo(99 + 0.45 - 0.691797, 6);
  });

  it('makes a front cell holdable that wasn’t, so the soldiers strike it', () => {
    // 40 bees, 14 soldiers: 2,0 as the hive's would recover 0.3 × (1 + 14/4/3) = 0.65/s against 0.692/s
    // of push. A wax level makes it 0.975/s.
    const s = crafted({ '2,0': { hold: D(1) } }, 40);
    expect(Object.keys(strikes(s))).not.toContain('2,0');
    expect(Object.keys(strikes(waxed(s, 1)))).toContain('2,0');
  });

  it('multiplies with a fort on the fort’s cell and the held cells beside it', () => {
    // No bees: a fort on 1,0 makes 0.3/s 1.2/s, and a wax level 1.8/s. 1,0 is pushed by 2,-1 and 1,1 (0.1203125/s each).
    const cells = { '2,0': { side: 'hive' as const, hold: D(90) }, '1,0': { hold: D(50) } };
    const s = advance(waxed({ ...crafted(cells, 0), buildings: { '1,0': 'fort' as const } }, 1), 1, 'focus');
    expect(s.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(90 + 1.8 - 0.691797, 6);
    expect(s.map.cells['1,0']!.hold.toNumber()).toBeCloseTo(50 + 1.8 - 2 * 0.1203125, 6);
  });
});

/** The least recovery per second on the hive's front cells. */
const least = (s: GameState): number => Math.min(...hiveFront(s).map((key) => recoveryOn(s, key)));

describe('the wax readout (spec 05, Engine)', () => {
  it('reads the next wax level: its price, its factor and the least recovery on the hive’s front before and after', () => {
    const s = saved(RICH);
    const wax = strengthReadout(s).kinds.find((k) => k.kind === 'wax')!;
    expect(wax).toMatchObject({ name: 'Wax', level: 0, effect: 'recovery', factor: 1.5, price: 30000, affordable: true });
    expect(wax.before).toBeCloseTo(least(s), 12);
    expect(wax.after).toBeCloseTo(wax.before * 1.5, 12);
  });

  it('gives as its after the recovery play then gives on that cell', () => {
    const s = saved(RICH);
    const next = strengthReadout(s).kinds.find((k) => k.kind === 'wax')!;
    const bought = buy(s);
    const key = hiveFront(bought).find((k) => recoveryOn(bought, k) === least(bought))!;
    // Its hold set short of full by hand: one second of focus gains it its recovery less its push back.
    const begun = acted(bought, { type: 'beginFocus', habit: 'h1', minutes: 25, at: AT });
    const after = advanceTo({ ...begun, map: { ...begun.map, cells: { ...begun.map.cells, [key]: { ...begun.map.cells[key]!, hold: D(50) } } } }, AT + 1000);
    expect(after.map.cells[key]!.hold.toNumber()).toBeCloseTo(50 + next.after - pushedOn(bought.map.cells, key), 9);
  });
});

describe('brood and wax in tending (spec 05, Engine)', () => {
  it('leave levels, honey, the brood and the ground as they were through an hour of tending', () => {
    // 130 minutes saved, 66 117 honey, cover both first levels (30 000 each).
    const s = acted(saved(130), { type: 'buyLevel', kind: 'brood', at: 130 * MIN }, { type: 'buyLevel', kind: 'wax', at: 130 * MIN });
    const later = advance(advanceTo(s, 190 * MIN), 3600, 'tending');
    expect(later.strength.levels).toEqual({ brood: 1, stingers: 0, wax: 1 });
    expect(later.honey.eq(s.honey)).toBe(true);
    expect(later.hive).toEqual(s.hive);
    expect(later.map).toEqual(s.map);
  });
});
