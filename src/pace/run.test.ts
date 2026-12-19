import { describe, expect, it } from 'vitest';
import { acted, focusing, hiddenAt } from '../engine/cadence.test-helper';
import { advanceTo, initialState, mayOrderLevel, DEFAULT_ORDERS, depthOf, fallen, isSession, shellOf, type GameState } from '../engine/engine';
import { lastCell } from '../engine/ground.test-helper';
import { saved } from '../engine/saved.test-helper';
import { D } from '../engine/num';
import { findGaps, stretches, type Point } from './gaps';
import { backToTending, nextHabit } from './cycle';
import { groundEvents } from './ground-events';
import { couldAfford, FALLS, MILESTONES, runPace } from './run';

const MIN = 60 * 1000;

/**
 * A new game on Propylaia with two allowance points bought: a hive that takes
 * ground within the run (#341: on Lilith a new game's 12 bees stall), and
 * whose list's third kind, a lodge, finds a point free. Its runs stop at
 * her fall, before the swarm lays out Lilith afresh.
 */
const grown = (): GameState => {
  // The two points' honey, 700 and 700 × 2.2, given by hand over the 160 a new game starts with (no play earns it without taking ground first), then bought.
  const s = initialState(0);
  const bought = acted({ ...s, honey: s.honey.add(700 + 1540) }, { type: 'buyPoint', at: 0 }, { type: 'buyPoint', at: 0 });
  if (!bought.honey.eq(s.honey)) throw new Error('two points no longer cost 700 and 1,540');
  return bought;
};

/** `grown()` with two combs marked on the shell's ground beside the hive's (the plain player marks none there): sites the run raises. */
const marked = (): GameState => ({ ...grown(), sites: { '1,1': 'comb', '2,-1': 'comb' } });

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
    // Her holds as played (#344), a new game's bees take ground on Lilith from the first hour.
    expect(report.ground).toEqual([4, 14, 44]);
    // A hive that takes ground reports it growing, and never shrinking: no held cell is lost.
    const { ground, state } = runPace(2.5, grown(), 'propylaia');
    expect(fallen(state)).toBe(true);
    expect(ground).toHaveLength(Math.ceil(state.credited / 3600));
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

  it('keeps default orders but for the build-up order, and builds from its own list: an armoury first', () => {
    expect({ ...report.state.orders, buildUp: [] }).toEqual(DEFAULT_ORDERS);
    const kinds = Object.values({ ...report.state.buildings, ...report.state.sites });
    expect(kinds[0]).toBe('armoury');
  });

  it('times its first deployment and its first deposit taken against the first session', () => {
    expect(MILESTONES.map((m) => [m.id, m.label, m.target]).slice(2, 4)).toEqual([
      ['first-deployment', 'First deployment', 'within the first session'],
      ['first-deposit', 'First deposit taken', 'within the first session'],
    ]);
    // Its first comb site costs 150 honey, paid within minutes.
    expect(report.reached.find((m) => m.id === 'first-deployment')!.hours * 60).toBeLessThan(50);
  });

  it('orders every level its buildings lack, after tending', () => {
    for (const cell of Object.keys(report.state.buildings)) expect(mayOrderLevel(report.state, cell), cell).toBe(false);
  });
});

describe('the pace runner times each shell’s fall (spec 05 and spec 06, Pace runner)', () => {
  it('pins Propylaia’s and Lilith’s, set by play, and names each later one against progression-map.md’s cumulative time ±15% from Lilith’s pin (#352)', () => {
    expect(FALLS.map((m) => [m.id, m.label, m.target])).toEqual([
      ['propylaia-falls', 'Propylaia falls', 'set by play, pinned at 1:26:11'],
      ['lilith-falls', 'Lilith falls', 'set by play, pinned at 4:16:15'],
      ['gamaliel-falls', 'Gamaliel falls', '7:01 to 9:31'],
      ['samael-falls', 'Samael falls', '11:42 to 15:51'],
      ['aarab-zaraq-falls', "A'arab Zaraq falls", '18:04 to 24:28'],
      ['thagirion-falls', 'Thagirion falls', '26:34 to 35:58'],
      ['golachab-falls', 'Golachab falls', '38:03 to 51:30'],
      ['ghagsheblah-falls', "Gha'agsheblah falls", '53:21 to 72:12'],
      ['choronzon-falls', 'Choronzon falls', '95:51 to 129:42'],
      ['satariel-falls', 'Satariel falls', '121:21 to 164:12'],
      ['ghagiel-falls', 'Ghagiel falls', '153:39 to 207:54'],
      ['thaumiel-falls', 'Thaumiel falls', '191:54 to 259:39'],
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
    // 10.2 jelly: Fecund and Viaticum at 5 each (in the panel's order), then nothing (Quickening 5 more than the 0.2 left).
    expect(gamaliel!.powers).toEqual(['fecund', 'viaticum']);
    expect(report.state.queen).toEqual({ fecund: 1, viaticum: 1, quickening: 0, temenos: 0 });
  });

  it('times each attempt’s milestones from the attempt’s own start', () => {
    // Gamaliel's own first deployment, after Lilith's.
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
    const report = runPace(2.5, marked(), 'propylaia');
    const named = (label: string) => report.events.filter((e) => e.label === label);
    const deployed = Object.values(report.state.hive.deployed).reduce((n, d) => n + d, 0);
    expect(deployed).toBeGreaterThan(1);
    expect(named('Deployment')).toHaveLength(deployed);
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
    const deposit = report.reached.find((m) => m.id === 'first-deposit')!.hours;
    const longest = (points: readonly Point[]) => Math.max(...stretches(points, report.credited).filter((g) => g.from.hours >= deposit).map((g) => g.to.hours - g.from.hours));
    const timeline = [...report.reached, ...report.events].sort((a, b) => a.hours - b.hours);
    // The milestones alone leave a long stretch from the first deposit to the run's end; the deposits and depths taken after it break it.
    expect(longest(timeline)).toBeLessThan(longest(report.reached));
    expect(report.gaps).toEqual(findGaps(timeline, report.credited));
  });

  it('doesn’t count a strength level bought', () => {
    // 80 minutes saved: enough for stingers' first level (88).
    const tending = saved(80);
    expect(groundEvents(tending, acted(tending, { type: 'buyLevel', kind: 'stingers', at: tending.clock! }), 1)).toEqual([]);
  });
});

describe('the pace runner counts the levels a tending could afford (spec 05, Pace runner)', () => {
  const report = runPace(2.5, initialState(0, 'lilith'));

  it('counts the purchases the honey covers, bought cheapest first', () => {
    // Cheapest first, on Lilith: each of five kinds' first level 88 (wax processing among them, #344), then each's second 132, its third 198. Their running sums: 88 to 440, then 572 to 1 100, then 1 298.
    const fresh = advanceTo(initialState(0, 'lilith'), 0);
    expect(couldAfford(fresh)).toBe(1); // 160 honey
    const sums = [88, 176, 264, 352, 440, 572, 704, 836, 968, 1100, 1298];
    sums.forEach((honey, i) => {
      expect(couldAfford({ ...fresh, honey: D(honey) })).toBe(i + 1);
      expect(couldAfford({ ...fresh, honey: D(honey - 1) })).toBe(i);
    });
  });

  it('counts it in each tending, the attempt’s first before its first session among them, before the plain player buys', () => {
    const { afford } = report.attempts[0]!;
    expect(afford).toHaveLength(report.sessions + 1);
    expect(afford.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    // No tending buys more than its honey could afford.
    expect(report.buys.every((b, i) => b.length <= afford[i]!)).toBe(true);
  });
});

describe('the plain player buys strength in each tending (spec 04 and spec 05, The plain player)', () => {
  const report = runPace(2.5, initialState(0, 'lilith'));

  it('records what each tending bought, the first before any session among them, and every level held was bought so (#352: the rest on the cheapest level)', () => {
    expect(report.buys).toHaveLength(report.sessions + 1);
    const { levels, points } = report.state.strength;
    const count = (what: string) => report.buys.flat().filter((b) => b === what).length;
    expect([levels.foragers, levels.craft, levels.stingers, levels.brood]).toEqual([count('foragers'), count('craft'), count('stingers'), count('brood')]);
    // Its tending buys the points the honey covers before it buys strength (`tend`): none is left for the buying to pick.
    expect(count('point')).toBe(0);
    expect(points).toBeGreaterThan(0);
    expect(report.buys.flat().length).toBeGreaterThan(0);
  });
});
