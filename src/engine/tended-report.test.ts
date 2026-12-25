import { describe, expect, it } from 'vitest';
import { advance, advanceTo, bees, returnReport, type GameState, type ReportLine, type ReportLineKind } from './engine';
import { fmt, sub } from './num';
import { acted, habited } from './cadence.test-helper';
import { kinds } from './report';
import { army, trained } from './ground.test-helper';
import { saved } from './saved.test-helper';

/**
 * The return report of the tended hive (spec 03, Made exact: the return
 * report, #348): what the hive did by itself while the player was away, each
 * number the same as the one read from the state (readouts equal play).
 */

const MIN = 60_000;

/** A new game on Lilith (seed 0) with an armoury and its 5 soldiers, its hour-long focus session played and ended: she sends husks, the hive takes cells and walls them. */
function hourOnLilith(): GameState {
  return acted(advanceTo(acted(army(habited(), 5), { type: 'beginFocus', habit: 'h1', minutes: 60, at: 0 }), 60 * MIN), { type: 'endFocus', at: 60 * MIN });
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
 * A first 50 minutes saved on Lilith, then an armoury with soldiers and a
 * lodge with builders set by hand, no wall kept and every wall bare, for a
 * 50-minute session: her husks take cells back.
 */
function bare(): { start: GameState; end: GameState } {
  const s = trained(army(saved(50), 5), { builders: 2 });
  const start = acted({ ...s, walls: Object.fromEntries(Object.keys(s.walls).map((k) => [k, { wax: 0, scaffolds: 0 }])) }, { type: 'setKeep', keep: 0, at: s.clock! });
  return { start, end: session(start, 50) };
}

/** The levels of the hive's cells, added up: a cell she takes back keeps half. */
const levelsSum = (s: GameState): number => Object.values(s.levels).reduce((n, l) => n + l.level, 0);

describe('readouts equal play (#348)', () => {
  it('the honey made less the scaffolds’ honey is the honey gained in the hour', () => {
    const s = hourOnLilith();
    const t = s.hive.tally;
    const was = from(s).tally;
    const spent = sub(t.scaffoldHoney, was.scaffoldHoney);
    expect(sub(sub(t.made, was.made), spent).toNumber()).toBeCloseTo(sub(s.honey, from(s).honey).toNumber(), 6);
  });

  it('counts the cells lost by cell, her husks, the levels and the bees as the state holds them', () => {
    const { start, end } = bare();
    const lines = returnReport(end);
    const value = (kind: ReportLineKind) => lines.find((l) => l.kind === kind);
    const lost = end.hive.cellsLost - start.hive.cellsLost;
    expect(lost).toBeGreaterThan(0);
    expect(value('ground')!.detail).toMatch(new RegExp(`(^|· )${lost} lost$`));
    const byCell = value('lostToHusks')!;
    expect(byCell.value).toBe(`${lost}`);
    const named = byCell.detail!.split(' · ').map((part) => part.split(' ×'));
    expect(named.reduce((n, [, times]) => n + Number(times ?? 1), 0)).toBe(lost);
    // Each a cell of the map; the hive may have taken it again since.
    for (const [key] of named) expect(end.map.cells[key!]).toBeDefined();
    const died = Number(value('husks')!.detail!.split(' ')[0]);
    expect(value('husks')!.value).toBe(`${died + lost} came`);
    // The levels the builders raised: what the cells have more of, and what she took off those she took back.
    let [s, taken] = [start, 0];
    while (s.hive.played < end.hive.played) {
      const next = advance(s, 1, 'focus');
      for (const [key, l] of Object.entries(s.levels)) taken += Math.max(0, l.level - (next.levels[key]?.level ?? 0));
      s = next;
    }
    expect(levelsSum(s)).toBe(levelsSum(end));
    expect(value('levels')!.value).toBe(`+${levelsSum(end) - levelsSum(start) + taken}`);
    expect(value('bees')!.value).toBe(`+${bees(end).total - from(end).bees}`);
    // Each building on a cell she took is stopped, and the line names it.
    const stopped = value('buildingsLost');
    expect(stopped === undefined).toBe(end.hive.buildingsLost.lodge + end.hive.buildingsLost.armoury === 0);
  });
});

describe('the kinds a line names (#348)', () => {
  it('writes a kind counted more than once with its count', () => {
    expect(kinds({ heart: 0, nursery: 1, lodge: 0, armoury: 2 })).toBe('nursery · armoury ×2');
  });
});
