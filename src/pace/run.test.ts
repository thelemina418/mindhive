import { describe, expect, it } from 'vitest';
import { acted, focusing, hiddenAt } from '../engine/cadence.test-helper';
import { advanceTo, initialState, DEFAULT_ORDERS, depthOf, fallen, isSession, shellOf, type GameState } from '../engine/engine';
import { lastCell } from '../engine/ground.test-helper';
import { saved, savedMore } from '../engine/saved.test-helper';
import { D } from '../engine/num';
import { findGaps, stretches, type Point } from './gaps';
import { backToTending, nextHabit } from './cycle';
import { siteFor } from './sites';
import { groundEvents } from './ground-events';
import { couldAfford, FALLS, MILESTONES, runPace } from './run';

const MIN = 60 * 1000;

/**
 * A new game on Propylaia with two allowance points bought: a hive that takes
 * ground within the run (#341: on Lilith a new game's 12 bees stall), and
 * whose list's third kind, a second comb, finds a point free. Its runs stop at
 * her fall (about 1:40 credited), before the swarm lays out Lilith afresh.
 */
const grown = (): GameState => {
  const s = initialState(0);
  return { ...s, strength: { ...s.strength, points: 2 } };
};

describe('the plain player plays the cadence (spec 03, Pace runner)', () => {
  const report = runPace(2.5, initialState(0, 'lilith'));

  it('makes seven habits, one a planet, ☉ first and the rest in Tree order, and works them in turn', () => {
    expect(report.state.habits.map((h) => h.planet)).toEqual(['Sun', 'Saturn', 'Jupiter', 'Mars', 'Venus', 'Mercury', 'Moon']);
    expect(report.state.history.filter(isSession).map((e) => e.habit)).toEqual(['h1', 'h2', 'h3']);
  });

  it('rotates evenly: after the seventh habit, back to the first', () => {
    // Seven sessions played: the eighth is on h1 again, and each habit has had one.
    const seven = Array.from({ length: 7 }, (_, i) => ({ kind: 'session' as const, at: i, habit: `h${i + 1}`, planet: report.state.habits[i]!.planet, credited: 3000 }));
    const s = { ...report.state, history: seven };
    expect(nextHabit(s)).toBe('h1');
    expect(nextHabit({ ...s, history: seven.slice(0, 4) })).toBe('h5');
  });

  it('reports the ground held at each whole credited hour, from the Heart’s four cells at 0', () => {
    // A new game's 12 bees take no ground (#340): it stalls on the Heart's four cells.
    expect(report.ground).toEqual([4, 4, 4]);
    // A hive that takes ground reports it growing, and never shrinking: no held cell is lost.
    const { ground, state } = runPace(2.5, grown(), 'propylaia');
    expect(fallen(state)).toBe(true);
    expect(ground).toHaveLength(2);
    expect(ground[0]).toBe(4);
    expect(ground[1]).toBeGreaterThan(4);
    expect(ground).toEqual([...ground].sort((a, b) => a - b));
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
  const report = runPace(2.5, initialState(0, 'lilith'));
  const without = (s: GameState, key: string): GameState => ({ ...s, buildings: Object.fromEntries(Object.entries(s.buildings).filter(([k]) => k !== key)) });

  it('keeps default orders, and builds from its own list: a comb and a fort first', () => {
    expect(report.state.orders).toEqual(DEFAULT_ORDERS);
    const kinds = Object.values({ ...report.state.buildings, ...report.state.sites });
    expect(kinds).toContain('comb');
    expect(kinds).toContain('fort');
  });

  it('times its first deployment and its first deposit taken against the first session', () => {
    expect(MILESTONES.map((m) => [m.id, m.label, m.target]).slice(2, 4)).toEqual([
      ['first-deployment', 'First deployment', 'within the first session'],
      ['first-deposit', 'First deposit taken', 'within the first session'],
    ]);
    // Its first comb site costs 150 honey, paid within minutes.
    expect(report.reached.find((m) => m.id === 'first-deployment')!.hours * 60).toBeLessThan(50);
  });

  it('leaves its fort, after tending, on the cell `siteFor` gives a fort once that fort is taken away', () => {
    const fort = Object.keys(report.state.buildings).find((k) => report.state.buildings[k] === 'fort');
    expect(fort).toBeDefined();
    expect(siteFor(without(report.state, fort!), 'fort')).toBe(fort);
  });

  it('counts, for each credited hour, the tendings in which its move changed the fort’s cell', () => {
    expect(report.fortMoves).toHaveLength(3);
    expect(report.fortMoves.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
  });
});

describe('the pace runner times each shell’s fall (spec 05 and spec 06, Pace runner)', () => {
  it('names Propylaia’s against about 1 credited hour, Lilith’s against hers 3 hours later, and each later one against progression-map.md’s cumulative time ±15%', () => {
    expect(FALLS.map((m) => [m.id, m.label, m.target])).toEqual([
      ['propylaia-falls', 'Propylaia falls', '0:40 to 1:40'],
      ['lilith-falls', 'Lilith falls', '3:30 to 4:30'],
      ['gamaliel-falls', 'Gamaliel falls', '6:48 to 9:12'],
      ['samael-falls', 'Samael falls', '11:28 to 15:32'],
      ['aarab-zaraq-falls', "A'arab Zaraq falls", '17:51 to 24:09'],
      ['thagirion-falls', 'Thagirion falls', '26:21 to 35:39'],
      ['golachab-falls', 'Golachab falls', '37:49 to 51:11'],
      ['ghagsheblah-falls', "Gha'agsheblah falls", '53:07 to 71:53'],
      ['choronzon-falls', 'Choronzon falls', '95:37 to 129:23'],
      ['satariel-falls', 'Satariel falls', '121:07 to 163:53'],
      ['ghagiel-falls', 'Ghagiel falls', '153:25 to 207:35'],
      ['thaumiel-falls', 'Thaumiel falls', '191:40 to 259:20'],
      ['shell-11-falls', 'Shell 11 falls', 'its own 1.15× to 1.55× Thaumiel’s'],
    ]);
  });

  it('ends the run at Shell 11’s fall (spec 08, Pace runner)', () => {
    const report = runPace(10, lastCell('shell-11'));
    expect(fallen(report.state)).toBe(true);
    const fall = report.reached.find((m) => m.id === 'shell-11-falls')!;
    expect(fall.hours * 3600).toBeLessThan(5);
    expect(report.credited).toBe(fall.hours);
    expect(report.sessions).toBe(0);
    expect(report.attempts.map((a) => a.shell)).toEqual(['shell-11']);
  });

  it('times Corona from Thaumiel’s fall', () => {
    const report = runPace(1, lastCell('thaumiel'), 'thaumiel');
    const fall = report.reached.find((m) => m.id === 'thaumiel-falls')!;
    expect(report.achievements).toEqual([{ id: 'corona', hours: fall.hours }]);
  });

  it('ends at the shell asked for instead: the imported start’s at Choronzon’s fall', () => {
    const report = runPace(10, lastCell('choronzon'), 'choronzon');
    expect(report.credited).toBe(report.reached.find((m) => m.id === 'choronzon-falls')!.hours);
    expect(report.attempts.map((a) => a.shell)).toEqual(['choronzon']);
    expect(report.achievements.map((a) => a.id)).toEqual(['transitus']);
  });
});

describe('the achievements (spec 08, Pace runner)', () => {
  it('are each timed as first held, those a start carries at its first credited second', () => {
    const start = { ...initialState(), deeds: { swarms: 2, abyssCrossed: false, stonesMade: 0, unsealed: [], vowsFulfilled: [], shellsFallen: [] } };
    expect(runPace(0.1, start).achievements).toEqual([{ id: 'examen', hours: 0 }]);
    expect(runPace(0.1).achievements).toEqual([]);
  });
});

describe('the plain player climbs the ladder (spec 06, Pace runner)', () => {
  // Lilith falls in the first second; the plain player plays out that session and its breather, swarms, and plays a session on Gamaliel.
  const report = runPace(1, lastCell());
  const [lilith, gamaliel] = report.attempts;

  it('plays out the session Lilith fell in, then swarms in the next tending and attempts the next shell up, with no vows', () => {
    expect(report.reached.find((m) => m.id === 'lilith-falls')!.hours * 3600).toBeLessThan(5);
    expect(report.attempts.map((a) => a.shell)).toEqual(['lilith', 'gamaliel']);
    expect(lilith!.to).toBeCloseTo(50 / 60);
    expect(gamaliel!.from).toBe(lilith!.to);
    expect(report.sessions).toBe(2);
    expect(report.state.ladder.shell).toBe('gamaliel');
    expect(report.state.vows).toEqual([]);
    expect(report.state.ladder.defeats.map((d) => d.shell)).toEqual(['lilith']);
  });

  it('reports the royal jelly of each attempt: Lilith’s bounty, and the tribute she paid over the rest of the session and its breather', () => {
    expect(lilith!.bounty).toBe(10);
    // 2% of 10 an hour, over about 50 minutes of session and a 10-minute breather played at twice the rate.
    expect(lilith!.tribute).toBeGreaterThan(0.2);
    expect(lilith!.tribute).toBeLessThan(0.25);
    expect(gamaliel!.bounty).toBe(0);
  });

  it('spends the jelly on the cheapest Queen power it can afford before leaving the bivouac', () => {
    // 10.2 jelly: Fecund at 5, then nothing (Fecund 10, Viaticum 8).
    expect(gamaliel!.powers).toEqual(['fecund']);
    expect(report.state.queen).toEqual({ fecund: 1, viaticum: 0, quickening: 0, temenos: 0 });
  });

  it('times each attempt’s milestones from the attempt’s own start', () => {
    // Gamaliel's hive stalls (#340), but raises its fort site: its own first deployment, after Lilith's.
    const deployed = report.reached.filter((m) => m.id === 'first-deployment');
    expect(deployed.map((m) => m.attempt)).toEqual([0, 1]);
    expect(deployed[1]!.hours).toBeGreaterThan(gamaliel!.from);
  });

  it('makes no farming check after Lilith: it starts at Gamaliel', () => {
    expect(report.farming).toEqual([]);
  });
});

describe('the pace runner counts ground events toward flat stretches (spec 05, Pace runner)', () => {
  const report = runPace(2.5, grown(), 'propylaia');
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
    const deepest = Math.max(...Object.keys(report.state.map.cells).filter((k) => report.state.map.cells[k]!.side === 'hive').map((k) => depthOf(shellOf(report.state), k)));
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
    // The milestones alone leave a long stretch from the first deposit to the run's end; the deposits and depths taken after it break it.
    expect(longest(timeline)).toBeLessThan(longest(report.reached));
    expect(report.gaps).toEqual(findGaps(timeline, report.credited));
  });

  it('doesn’t count a strength level bought', () => {
    // 80 minutes saved: enough for stingers' first level (1 500).
    const tending = saved(80);
    expect(groundEvents(tending, acted(tending, { type: 'buyLevel', kind: 'stingers', at: tending.clock! }), 1)).toEqual([]);
  });
});

describe('the pace runner counts the levels a tending could afford (spec 05, Pace runner)', () => {
  const report = runPace(2.5, initialState(0, 'lilith'));

  it('counts the purchases the honey covers, bought cheapest first', () => {
    // Cheapest first (#321), on Lilith: stingers 1 500, brood 15 000, stingers 50 000, the allowance
    // point 60 000, brood 90 000, stingers 150 000, the point 180 000. Their running sums: 1 500,
    // 16 500, 66 500, 126 500, 216 500, 366 500, 546 500.
    expect(couldAfford(advanceTo(initialState(0, 'lilith'), 0))).toBe(0); // 160 honey
    const one = saved(80);
    expect(one.honey.toNumber()).toBeGreaterThanOrEqual(1500);
    expect(one.honey.toNumber()).toBeLessThan(16500);
    expect(couldAfford(one)).toBe(1);
    const two = savedMore(saved(150), 30);
    expect(two.honey.toNumber()).toBeGreaterThanOrEqual(16500);
    expect(two.honey.toNumber()).toBeLessThan(66500);
    expect(couldAfford(two)).toBe(2);
    // The honey for more is set by hand, at each running sum and a honey short of it.
    const sums = [66_500, 126_500, 216_500, 366_500, 546_500];
    sums.forEach((honey, i) => {
      expect(couldAfford({ ...two, honey: D(honey) })).toBe(i + 3);
      expect(couldAfford({ ...two, honey: D(honey - 1) })).toBe(i + 2);
    });
  });

  it('counts it in each tending, before the plain player buys', () => {
    const { afford } = report.attempts[0]!;
    expect(afford).toHaveLength(report.sessions);
    expect(afford.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    // No tending buys more than its honey could afford.
    expect(report.buys.every((b, i) => b.length <= afford[i]!)).toBe(true);
  });
});

describe('the plain player buys strength in each tending (spec 05, Pace runner)', () => {
  const report = runPace(2.5, initialState(0, 'lilith'));

  it('records what each tending bought, at most two, and every level held was bought so', () => {
    expect(report.buys).toHaveLength(report.sessions);
    expect(report.buys.every((b) => b.length <= 2)).toBe(true);
    const { levels, points } = report.state.strength;
    const count = (what: string) => report.buys.flat().filter((b) => b === what).length;
    expect([levels.brood, levels.stingers, points]).toEqual([count('brood'), count('stingers'), count('point')]);
    expect(report.buys.flat().length).toBeGreaterThan(0);
  });
});
