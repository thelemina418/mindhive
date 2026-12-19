import { describe, expect, it } from 'vitest';
import { acted, habited } from './cadence.test-helper';
import { shortOfWax } from './laying.test-helper';
import { advance, advanceTo, bees, buildersNow, harvestOrderOf, hatchingNow, initialState, layingNow, perBee, strikePlanOf, TUNING, warmth, warmthAt, type GameState } from './engine';
import { rateFactor } from './blessings';

const MIN = 60_000;

/** A new game on Propylaia at its first tending, with a habit: 160 honey, 6 workers on plain ground, 2 builders and nothing bought. */
const firstTending = (): GameState => acted(advanceTo(initialState(0), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });

/** `state` with one level of `kind` bought (or none), played a second in focus: the state before and after. */
function aSecond(state: GameState, buy: 'foragers' | 'craft' | 'brood' | 'waxProcessing' | null): { before: GameState; after: GameState } {
  const at = state.clock!;
  const bought = buy === null ? state : acted(state, { type: 'buyLevel', kind: buy, at });
  const before = acted(bought, { type: 'beginFocus', habit: 'h1', minutes: 25, at });
  return { before, after: advance(before, 1, 'focus') };
}

describe('what one bee does with a kind’s levels (#412, item 3)', () => {
  it('foragers: a worker makes 0.1 honey/s on ground worth 1, 0.105 with a level, as a played second’s honey shows', () => {
    const s = firstTending();
    expect(bees(s).workers).toBe(6);
    // Every cell the six work is plain ground at level 0: worth 1.
    expect(harvestOrderOf(s).slice(0, 2).map((c) => c.worth)).toEqual([1, 1]);
    for (const buy of [null, 'foragers'] as const) {
      const { before, after } = aSecond(s, buy);
      expect(after.honey.sub(before.honey).toNumber() / 6).toBeCloseTo(perBee(s, 'foragers', buy === null ? 0 : 1), 12);
    }
    expect([perBee(s, 'foragers', 0), perBee(s, 'foragers', 1)]).toEqual([0.1, 0.1 * 1.05]);
  });

  it('foragers: counts ☉’s blessing, which every cell’s worth takes', () => {
    const s = { ...firstTending(), planetTime: { Sun: 3 * 3600 } };
    expect(rateFactor(s, 'Sun')).toBeGreaterThan(1);
    expect(perBee(s, 'foragers', 0)).toBeCloseTo(0.1 * rateFactor(s, 'Sun'), 12);
    const { before, after } = aSecond(s, null);
    expect(after.honey.sub(before.honey).toNumber() / 6).toBeCloseTo(perBee(s, 'foragers', 0), 12);
  });

  it('craft: a builder does 1 work/s, 1.05 with a level, as a played second’s building shows', () => {
    const s = firstTending();
    const work = (g: GameState) => Object.values(g.levels).reduce((n, l) => n + l.work, 0);
    for (const buy of [null, 'craft'] as const) {
      const { before, after } = aSecond(s, buy);
      const builders = buildersNow(before).length;
      expect(builders).toBe(2);
      expect((work(after) - work(before)) / builders).toBeCloseTo(perBee(s, 'craft', buy === null ? 0 : 1), 12);
    }
  });

  it('stingers: a soldier strikes 1 hold/s at warmth 1, the strike on the front being each soldier’s at its cell’s warmth', () => {
    const s = acted(advanceTo(acted(firstTending(), { type: 'beginFocus', habit: 'h1', minutes: 20, at: 0 }), 20 * MIN), { type: 'endFocus', at: 20 * MIN }, { type: 'dismiss', at: 20 * MIN });
    for (const level of [0, 3]) {
      const strong = { ...s, strength: { ...s.strength, levels: { ...s.strength.levels, stingers: level } } };
      const plan = strikePlanOf(strong);
      const struck = plan.front.reduce((n, c) => n + c.strike, 0);
      const warmthStruck = plan.front.flatMap((c) => (c.strike > 0 ? c.edges : [])).reduce((n, e) => n + e.soldiers * e.warmth, 0);
      expect(warmthStruck).toBeGreaterThan(0);
      expect(struck / warmthStruck).toBeCloseTo(perBee(s, 'stingers', level), 9);
    }
    expect(perBee(s, 'stingers', 1)).toBeCloseTo(TUNING.strike.perSoldier * 1.05, 12);
  });

  it('brood: a nurse adds 1/300 bees/s at warmth 1, 1.05 of it with a level, as the brood grows in play', () => {
    // Three nurses in a nursery on 1,0, at warmth 0.7.
    const s = acted(habited(), { type: 'place', kind: 'nursery', cell: '1,0', at: 0 }, { type: 'moveBees', caste: 'nurses', bees: 3, at: 0 });
    const nursed = 3 * warmthAt(warmth(s), '1,0');
    for (const buy of [null, 'brood'] as const) {
      const { before, after } = aSecond(s, buy);
      const brood = after.hive.brood - before.hive.brood;
      const own = hatchingNow({ ...before, hive: { ...before.hive, nurses: 0 } });
      expect((brood - own) / nursed).toBeCloseTo(perBee(s, 'brood', buy === null ? 0 : 1), 12);
    }
    expect(perBee(s, 'brood', 0)).toBeCloseTo(TUNING.nurse.hatch, 15);
  });

  it('wax processing: a worker lays 0.3 wax/s at warmth 1, 0.315 with a level, as a played second’s walls show', () => {
    const s = shortOfWax();
    const waxIn = (g: GameState) => Object.values(g.walls).reduce((n, w) => n + w.wax, 0);
    for (const buy of [null, 'waxProcessing'] as const) {
      const bought = buy === null ? s : acted(s, { type: 'buyLevel', kind: buy, at: 0 });
      const laying = layingNow(bought);
      const warmthLaid = laying.reduce((n, l) => n + l.layers * warmthAt(warmth(bought), l.key), 0);
      expect(warmthLaid).toBeGreaterThan(0);
      expect((waxIn(advance(bought, 1, 'focus')) - waxIn(bought)) / warmthLaid).toBeCloseTo(perBee(s, 'waxProcessing', buy === null ? 0 : 1), 12);
    }
    expect(perBee(s, 'waxProcessing', 1)).toBeCloseTo(0.3 * 1.05, 12);
  });
});
