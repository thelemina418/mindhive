import { describe, expect, it } from 'vitest';
import { advanceTo, bees, depthOf, mapCells, returnReport, shellById, type Cell, type GameState, type ReportLine, type ReportLineKind } from './engine';
import { D, fmt, sub } from './num';
import { acted, habited } from './cadence.test-helper';
import { kinds } from './report';
import { saved } from './saved.test-helper';
import { crafted } from './ground.test-helper';

/**
 * The return report of the tended hive (spec 03, Made exact: the return
 * report, #348): what the hive did by itself while the player was away, each
 * number the same as the one read from the state (readouts equal play).
 */

const MIN = 60_000;

/** A new game on Lilith (seed 0), its hour-long focus session played and ended: she sends husks, the hive takes cells and walls them. */
function hourOnLilith(): GameState {
  return acted(advanceTo(acted(habited(), { type: 'beginFocus', habit: 'h1', minutes: 60, at: 0 }), 60 * MIN), { type: 'endFocus', at: 60 * MIN });
}

/** The report's line of `kind`, or undefined. */
const lineOf = (s: GameState, kind: ReportLineKind): ReportLine | undefined => returnReport(s).find((l) => l.kind === kind);

/** The session's start, as the report kept it. */
const from = (s: GameState) => s.report!.from!;

describe('the return report of the tended hive (spec 03, Made exact #348)', () => {
  it('after an hour on Lilith says her husks died on the wax and the scaffolds raised, with their honey', () => {
    const s = hourOnLilith();
    const t = s.hive.tally;
    const was = from(s).tally;
    const came = t.husksCame - was.husksCame;
    const died = t.husksDied - was.husksDied;
    const scaffolds = t.scaffolds - was.scaffolds;
    expect(died).toBeGreaterThan(0);
    expect(scaffolds).toBeGreaterThan(0);
    expect(lineOf(s, 'husks')).toEqual({ kind: 'husks', name: 'Her husks', value: `${came} came`, detail: `${died} died on the wax` });
    const honey = sub(t.scaffoldHoney, was.scaffoldHoney);
    const made = sub(t.made, was.made);
    const share = Math.round((honey.toNumber() / made.toNumber()) * 100);
    expect(lineOf(s, 'scaffolds')).toEqual({ kind: 'scaffolds', name: 'Scaffolds', value: `${scaffolds} raised`, detail: `${fmt(honey)} honey · ${share}% of the honey made` });
  });
});

/** `state`, in tending, with a focus session of `minutes` on h1 begun at its clock, played out and ended. */
function session(state: GameState, minutes: number): GameState {
  const at = state.clock!;
  const end = at + minutes * MIN;
  return acted(advanceTo(acted(state, { type: 'beginFocus', habit: 'h1', minutes, at }), end), { type: 'endFocus', at: end });
}

/**
 * A first 50 minutes saved on Lilith, then an armoury on `1,0` with both its
 * levels ordered and every bee a soldier, soldiers past what the front can use, for a 50-minute
 * session: nothing makes honey or lays wax, so her husks take cells back,
 * the hive trains champions and builds the armoury up from what was saved.
 */
function armed(): { start: GameState; end: GameState } {
  const s = saved(50);
  const at = s.clock!;
  const start = acted(s, { type: 'place', kind: 'armoury', cell: '1,0', at }, { type: 'orderLevel', cell: '1,0', at }, { type: 'orderLevel', cell: '1,0', at }, { type: 'setOnlyUsable', onlyUsable: false, at }, { type: 'setCastes', soldiers: 100, at });
  return { start, end: session(start, 50) };
}

/** The levels of the hive's cells, added up: a cell she takes back keeps its level. */
const levelsSum = (s: GameState): number => Object.values(s.levels).reduce((n, l) => n + l.level, 0);

describe('readouts equal play (#348)', () => {
  it('the honey made less the scaffolds’ honey is the honey gained in the hour', () => {
    const s = hourOnLilith();
    const t = s.hive.tally;
    const was = from(s).tally;
    const spent = sub(t.scaffoldHoney, was.scaffoldHoney);
    expect(sub(sub(t.made, was.made), spent).toNumber()).toBeCloseTo(sub(s.honey, from(s).honey).toNumber(), 6);
  });

  it('counts the cells lost by cell, her husks, the champions, the levels and the bees as the state holds them', () => {
    const { start, end } = armed();
    const lines = returnReport(end);
    const value = (kind: ReportLineKind) => lines.find((l) => l.kind === kind);
    const lost = end.hive.cellsLost - start.hive.cellsLost;
    expect(lost).toBeGreaterThan(0);
    expect(value('ground')!.detail).toMatch(new RegExp(`· ${lost} lost$`));
    const byCell = value('lostToHusks')!;
    expect(byCell.value).toBe(`${lost}`);
    const named = byCell.detail!.split(' · ').map((part) => part.split(' ×'));
    expect(named.reduce((n, [, times]) => n + Number(times ?? 1), 0)).toBe(lost);
    // Each a cell of the map; the hive may have taken it again since.
    for (const [key] of named) expect(end.map.cells[key!]).toBeDefined();
    const died = Number(value('husks')!.detail!.split(' ')[0]);
    expect(value('husks')!.value).toBe(`${died + lost} came`);
    // Two champions from soldiers, at 250 and 450 honey, both by the hive.
    expect(end.hive.champions - start.hive.champions).toBe(2);
    expect(value('champions')).toEqual({ kind: 'champions', name: 'Champions', value: '+2', detail: '2 by the hive · 700 honey' });
    // The armoury built up from level 1 to 2.
    expect(end.buildingLevels['1,0']!.level).toBe(2);
    expect(value('builtUp')!.value).toBe('+1');
    expect(value('builtUp')!.detail).toMatch(/^armoury \+1 · \d/);
    expect(value('levels')!.value).toBe(`+${levelsSum(end) - levelsSum(start)}`);
    expect(value('bees')!.value).toBe(`+${bees(end).total - from(end).bees}`);
    // No worker: no honey made, no wax laid, so neither line shows.
    expect(value('honey')).toBeUndefined();
    expect(value('wax')).toBeUndefined();
    // With no honey coming in, the armoury's next level waits for it most of the session.
    expect(value('waited')).toEqual({ kind: 'waited', name: 'Waited for honey', value: expect.stringMatching(/^\d+ min$/), detail: 'building up' });
  });
});

describe('harrying in the report (#348)', () => {
  it('counts the minutes soldiers the front had no room for harried a cell', () => {
    // Propylaia held to depth 3 by 400 bees with soldiers past what the front can use: far more soldiers than her front's edges take, every second of the 10 minutes.
    const propylaia = shellById('propylaia');
    const cells: Record<string, Partial<Cell>> = {};
    for (const { key } of mapCells(propylaia)) if (depthOf(propylaia, key) <= 3) cells[key] = { side: 'hive', hold: D(100) };
    const start = acted(advanceTo(crafted(cells, 400, 'propylaia'), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
    const end = session(start, 10);
    expect(end.hive.tally.harried).toBe(600);
    expect(returnReport(end).find((l) => l.kind === 'harried')).toEqual({ kind: 'harried', name: 'Harried', value: '10 min', detail: 'soldiers the front had no room for' });
  });
});

describe('the kinds a line names (#348)', () => {
  it('writes a kind counted more than once in its plural', () => {
    expect(kinds({ nursery: 2, lodge: 1, armoury: 3, comb: 2, chandlery: 2, nectary: 0 })).toBe('2 nurseries · lodge · 3 armouries · 2 combs · 2 chandleries');
  });
});
