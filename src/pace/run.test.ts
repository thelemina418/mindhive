import { describe, expect, it } from 'vitest';
import { acted, focusing, hiddenAt } from '../engine/cadence.test-helper';
import { advanceTo, BUILDING_KINDS, initialState, DEFAULT_ORDERS, depthOf, isSession, shellOf, type GameState } from '../engine/engine';
import { broodOf, lastCell, unmarked } from '../engine/ground.test-helper';
import { bought, saved } from '../engine/saved.test-helper';
import { D } from '../engine/num';
import { findGaps, stretches, type Point } from './gaps';
import { backToTending, nextHabit } from './cycle';
import { groundEvents } from './ground-events';
import { couldAfford, FALLS, MILESTONES, runPace } from './run';

const MIN = 60 * 1000;

/**
 * A new game on Propylaia with 20 bees, set by hand: a hive that takes
 * ground and deposits within the run, and is still at it after an hour.
 * Its runs stop at her fall, before the swarm lays out Lilith afresh.
 */
const grown = (): GameState => {
  const s = initialState(0);
  return { ...s, hive: { ...s.hive, ...broodOf(20) } };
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
    expect(report.ground).toHaveLength(3);
    expect(report.ground[0]).toBe(4);
    // A hive that takes ground reports it growing, and never shrinking: no held cell is lost on Propylaia.
    const { ground, state } = runPace(2.5, grown(), 'propylaia');
    expect(state.ladder.defeats.map((d) => d.shell)).toEqual(['propylaia']);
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

describe('the plain player builds (spec 09, The plain player)', () => {
  // With no Queen power, Lilith's front gives the lodge no free cell for some three hours.
  const report = runPace(3.4, initialState(0, 'lilith'));

  it('keeps default orders but for the training queue, the nurses alone in it, and raises every building', () => {
    expect(report.state.orders).toEqual({ ...DEFAULT_ORDERS, queue: ['nurses'] });
    for (const kind of BUILDING_KINDS.filter((k) => k !== 'shrine')) expect(report.state.buildings[kind].level, kind).toBeGreaterThan(0);
    // The Shrine is met on Gamaliel.
    expect(report.state.buildings.shrine.level).toBe(0);
  });

  it('plays sessions of the length asked', () => {
    const short = runPace(1, initialState(0), undefined, 25);
    expect(short.state.history.filter(isSession).map((e) => e.credited)).toEqual([1500, 1500, 1500]);
  });

  it('times its first deposit taken against the first session', () => {
    expect(MILESTONES.map((m) => [m.id, m.label, m.target]).slice(0, 3).at(-1)).toEqual(['first-deposit', 'First deposit taken', 'within the first session']);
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
    expect(report.state.ladder.defeats.map((d) => d.shell)).toContain('shell-11');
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
  // Lilith falls in the first second; the hive swarms by itself to Gamaliel, the highest open, and plays out the session and its breather there.
  const report = runPace(1, lastCell());
  const [lilith, gamaliel] = report.attempts;

  it('swarms by itself the moment Lilith falls and attempts the next shell up, with no vows and nothing marked by hand', () => {
    const fell = report.reached.find((m) => m.id === 'lilith-falls')!.hours;
    expect(fell * 3600).toBeLessThan(5);
    expect(report.attempts.map((a) => a.shell)).toEqual(['lilith', 'gamaliel']);
    expect(lilith!.to * 3600).toBeLessThan(5);
    expect(gamaliel!.from).toBe(lilith!.to);
    expect(report.state.ladder.shell).toBe('gamaliel');
    expect(report.state.mark).toBe('highest');
    expect(report.state.vows).toEqual({});
    expect(report.state.ladder.defeats.map((d) => d.shell)).toEqual(['lilith']);
    expect(report.state.ladder.completions).toEqual([]);
  });

  it('reads Lilith’s fall in her own attempt and of her own shell, though the hive swarmed on in the same step', () => {
    expect(report.reached.find((m) => m.id === 'lilith-falls')!.attempt).toBe(0);
    expect(report.fell.map((f) => f.shell)).toEqual(['lilith']);
  });

  it('reports the royal jelly of each attempt: Lilith’s bounty, and nothing over time after it', () => {
    expect(lilith!.bounty).toBe(30);
    expect(lilith!.reliquaries).toBe(0);
    expect(gamaliel!.bounty).toBe(0);
  });

  it('spends the jelly on the cheapest Queen power it can afford in the first tending after, on Gamaliel', () => {
    // Lilith's 30 jelly and three of Gamaliel's reliquaries' 6 each: a first level of each of the six powers on offer, at 5 each (in its own order), then two at 8.
    expect(gamaliel!.reliquaries).toBe(18);
    expect(gamaliel!.powers).toEqual(['Venus', 'Sun', 'Moon', 'Mars', 'Jupiter', 'Saturn', 'Venus', 'Sun']);
    expect(report.state.queen).toEqual({ Venus: 2, Sun: 2, Moon: 1, Mars: 1, Jupiter: 1, Saturn: 1, Mercury: 0 });
  });

  it('times each attempt’s milestones from the attempt’s own start', () => {
    // Gamaliel's own first stall: her attempt starts with no soldiers.
    const stalls = report.reached.filter((m) => m.id === 'first-stall');
    expect(stalls.at(-1)!.attempt).toBe(1);
    expect(stalls.at(-1)!.hours).toBeGreaterThan(gamaliel!.from);
  });

  it('makes no farming check after Lilith: it starts at Gamaliel', () => {
    expect(report.farming).toEqual([]);
  });
});

describe('the pace runner counts ground events toward flat stretches (spec 05, Pace runner)', () => {
  // Nothing marked: the hive stays on Propylaia at her fall, so the run ends on the ground it counted.
  const report = runPace(2.5, unmarked(grown()), 'propylaia');
  const named = (label: string) => report.events.filter((e) => e.label === label);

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

  it('doesn’t count a building level raised', () => {
    const tending = saved(80);
    expect(groundEvents(tending, bought(tending, ['armoury'], tending.clock!), 1)).toEqual([]);
  });
});

describe('the pace runner counts the levels a tending could afford (spec 05, Pace runner)', () => {
  const report = runPace(2.5, initialState(0, 'lilith'));

  it('counts the purchases the honey covers, bought cheapest first', () => {
    // Cheapest first: the first level of the Heart and of the three buildings her first ground has cells for, 120 each, then each's second, 420. Their running sums: 120 to 480, then 900 to 2 160.
    const fresh = advanceTo(initialState(0, 'lilith'), 0);
    expect(couldAfford(fresh)).toBe(4); // 540 honey
    const sums = [120, 240, 360, 480, 900, 1320, 1740, 2160];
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

describe('the plain player raises buildings in each tending (spec 09, The plain player)', () => {
  const report = runPace(2.5, initialState(0, 'lilith'));

  it('records what each tending raised, the first before any session among them, and every level held was raised so', () => {
    expect(report.buys).toHaveLength(report.sessions + 1);
    const count = (kind: string) => report.buys.flat().filter((b) => b === kind).length;
    for (const kind of BUILDING_KINDS) expect(report.state.buildings[kind].level, kind).toBe(count(kind));
    // 540 honey covers four first levels at the first tending.
    expect(report.buys[0]).toEqual(['armoury', 'chandlery', 'heart', 'nursery']);
  });
});
