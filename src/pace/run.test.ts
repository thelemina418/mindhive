import { describe, expect, it } from 'vitest';
import { acted, focusing, hiddenAt } from '../engine/cadence.test-helper';
import { advanceTo, initialState, DEFAULT_ORDERS, DEFAULT_PLAN, deploySite, depthOf, fallen, isSession, LILITH_HEART, mapCells, type GameState } from '../engine/engine';
import { crafted } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { findGaps, stretches, type Point } from './gaps';
import { backToTending, couldAfford, groundEvents, MILESTONES, runPace } from './run';

const MIN = 60 * 1000;

describe('the plain player plays the cadence (spec 03, Pace runner)', () => {
  const report = runPace(2.5);

  it('makes its ☉ and ☽ habits and works them in turn, starting with ☉', () => {
    expect(report.state.habits.map((h) => [h.name, h.planet])).toEqual([
      ['Writing', 'Sun'],
      ['Reading', 'Moon'],
    ]);
    expect(report.state.history.filter(isSession).map((e) => e.habit)).toEqual(['h1', 'h2', 'h1']);
  });

  it('reports the ground held at each whole credited hour, from the Heart’s four cells at 0', () => {
    expect(report.ground).toHaveLength(3);
    expect(report.ground[0]).toBe(4);
    // Ground is taken in the first hour (first ground at 4:57), so the hive holds more by 1:00:00.
    expect(report.ground[1]).toBeGreaterThan(4);
  });
});

describe('the plain player’s way back to tending', () => {
  it('answers an owed honesty report Working, then closes the return report with Tend', () => {
    const owed = acted(advanceTo(hiddenAt(focusing(25), MIN), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });
    const s = backToTending(owed, 40 * MIN);
    expect(s.honesty).toBeNull();
    expect(s.report).toBeNull();
    expect(s.credited).toBe(2400);
  });

  it('closes the return report with Tend when no honesty report is owed', () => {
    const ended = acted(advanceTo(focusing(25), 25 * MIN), { type: 'endFocus', at: 25 * MIN });
    const s = backToTending(ended, 25 * MIN);
    expect(s.report).toBeNull();
    expect(s.credited).toBe(1500);
  });
});

describe('the plain player builds (spec 04, Pace runner)', () => {
  const report = runPace(2.5);
  const without = (s: GameState, key: string): GameState => ({ ...s, buildings: Object.fromEntries(Object.entries(s.buildings).filter(([k]) => k !== key)) });

  it('keeps default orders and the default plan', () => {
    expect(report.state.orders).toEqual(DEFAULT_ORDERS);
    expect(report.state.buildPlan.kinds).toEqual(DEFAULT_PLAN.kinds);
  });

  it('times its first deployment and its first deposit taken against the first session', () => {
    expect(MILESTONES.map((m) => [m.id, m.label, m.target]).slice(2, 4)).toEqual([
      ['first-deployment', 'First deployment', 'within the first session'],
      ['first-deposit', 'First deposit taken', 'within the first session'],
    ]);
    // The plan's first comb costs 150 honey, paid within minutes.
    expect(report.reached.find((m) => m.id === 'first-deployment')!.hours * 60).toBeLessThan(50);
  });

  it('leaves its fort, after tending, on the cell `deploySite` gives a fort once that fort is taken away', () => {
    const fort = Object.keys(report.state.buildings).find((k) => report.state.buildings[k] === 'fort');
    expect(fort).toBeDefined();
    expect(deploySite(without(report.state, fort!), 'fort')).toBe(fort);
  });

  it('counts, for each credited hour, the tendings in which its move changed the fort’s cell', () => {
    expect(report.fortMoves).toHaveLength(3);
    expect(report.fortMoves.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
  });
});

/** A game (seed 5) in which the hive holds every cell but Lilith's heart, struck down to a hold of 1: she falls in the first second struck. */
const lastCell = (): GameState => {
  const cells = Object.fromEntries(mapCells().map(({ key }) => [key, key === LILITH_HEART ? { hold: D(1) } : { side: 'hive' as const, yield: 1 as const }]));
  return crafted(cells, 400);
};

describe('the pace runner times Lilith’s fall (spec 05, Pace runner)', () => {
  it('names it against its target of about 3 credited hours', () => {
    expect(MILESTONES.find((m) => m.id === 'lilith-falls')).toMatchObject({ label: 'Lilith falls', target: '2:30 to 3:30' });
  });

  it('ends the run at the fall: the attempt is over', () => {
    const report = runPace(10, lastCell());
    expect(fallen(report.state)).toBe(true);
    const fall = report.reached.find((m) => m.id === 'lilith-falls')!;
    expect(fall.hours * 3600).toBeLessThan(5);
    expect(report.credited).toBe(fall.hours);
    expect(report.sessions).toBe(0);
  });
});

describe('the pace runner counts ground events toward flat stretches (spec 05, Pace runner)', () => {
  const report = runPace(2.5);
  const named = (label: string) => report.events.filter((e) => e.label === label);

  it('counts every deployment, not only the first', () => {
    const { comb, fort } = report.state.hive.deployed;
    expect(comb + fort).toBeGreaterThan(1);
    expect(named('Deployment')).toHaveLength(comb + fort);
  });

  it('counts every deposit taken, not only the first', () => {
    const first = report.reached.find((m) => m.id === 'first-deposit')!;
    expect(named('Deposit taken')[0]!.hours).toBe(first.hours);
    expect(named('Deposit taken').length).toBeGreaterThanOrEqual(Object.values(report.state.map.cells).filter((c) => c.side === 'hive' && c.yield > 1).length);
  });

  it('counts each new depth once, the first time the hive holds a cell of it', () => {
    const depths = report.events.filter((e) => e.label.startsWith('Depth ')).map((e) => e.label);
    const deepest = Math.max(...Object.keys(report.state.map.cells).filter((k) => report.state.map.cells[k]!.side === 'hive').map(depthOf));
    expect(depths).toEqual(Array.from({ length: deepest - 1 }, (_, i) => `Depth ${i + 2} reached`));
  });

  it('times them in order, within the run', () => {
    const hours = report.events.map((e) => e.hours);
    expect(hours).toEqual([...hours].sort((a, b) => a - b));
    expect(hours.every((h) => h > 0 && h <= report.credited)).toBe(true);
  });

  it('judges flat stretches between them as between milestones', () => {
    const longest = (points: readonly Point[]) => Math.max(...stretches(points, report.credited).map((g) => g.to.hours - g.from.hours));
    const timeline = [...report.reached, ...report.events].sort((a, b) => a.hours - b.hours);
    // The milestones alone leave the first deposit (0:07:30) to the first stall (2:17:00); the deployments, deposits and depths between break it.
    expect(longest(timeline)).toBeLessThan(longest(report.reached));
    expect(report.gaps).toEqual(findGaps(timeline, report.credited));
  });

  it('doesn’t count a strength level bought', () => {
    const tending = { ...report.state, honey: D(1e6) };
    expect(groundEvents(tending, acted(tending, { type: 'buyLevel', kind: 'stingers', at: tending.clock! }), 2.5)).toEqual([]);
  });
});

describe('the pace runner counts the levels a tending could afford (spec 05, Pace runner)', () => {
  const report = runPace(2.5);
  // A fresh hive in tending, holding no levels, with a crafted purse.
  const withHoney = (honey: number): GameState => ({ ...advanceTo(initialState(), 0), honey: D(honey) });

  it('counts the purchases the honey covers, bought cheapest first', () => {
    // Cheapest first: stingers 10 000, then brood, stingers and wax at 30 000 each, then the allowance point 60 000, then brood, stingers and wax at 90 000.
    expect(couldAfford(withHoney(9999))).toBe(0);
    expect(couldAfford(withHoney(10000))).toBe(1);
    expect(couldAfford(withHoney(39999))).toBe(1);
    expect(couldAfford(withHoney(40000))).toBe(2);
    expect(couldAfford(withHoney(100000))).toBe(4);
    expect(couldAfford(withHoney(159999))).toBe(4);
    expect(couldAfford(withHoney(160000))).toBe(5);
    expect(couldAfford(withHoney(340000))).toBe(7);
    expect(couldAfford(withHoney(429999))).toBe(7);
    expect(couldAfford(withHoney(430000))).toBe(8);
  });

  it('counts it in each tending, before the plain player buys', () => {
    expect(report.afford).toHaveLength(report.sessions);
    expect(report.afford.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    // No tending buys more than its honey could afford.
    expect(report.buys.every((b, i) => b.length <= report.afford[i]!)).toBe(true);
  });
});

describe('the plain player buys strength in each tending (spec 05, Pace runner)', () => {
  const report = runPace(2.5);

  it('records what each tending bought, at most two, and every level held was bought so', () => {
    expect(report.buys).toHaveLength(report.sessions);
    expect(report.buys.every((b) => b.length <= 2)).toBe(true);
    const { levels, points } = report.state.strength;
    const count = (what: string) => report.buys.flat().filter((b) => b === what).length;
    expect([levels.brood, levels.stingers, levels.wax, points]).toEqual([count('brood'), count('stingers'), count('wax'), count('point')]);
    expect(report.buys.flat().length).toBeGreaterThan(0);
  });
});
