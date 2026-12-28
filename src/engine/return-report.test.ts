import { describe, expect, it } from 'vitest';
import { advanceTo, depthOf, distance, heartOf, initialState, mapCells, permits, returnReport, shellById, type Cell, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited, hiddenAt } from './cadence.test-helper';
import { armed, army, builtUp, crafted, LILITH_HEART, raised, trained } from './ground.test-helper';

const MIN = 60_000;

/** The report's lines by kind, in order. */
const kinds = (s: GameState) => returnReport(s).map((l) => l.kind);

/** A game whose hive holds every cell but Lilith's heart, at `hold`, its clock started at 0. */
function besieged(hold: number): GameState {
  const cells: Record<string, Partial<Cell>> = {};
  for (const key of Object.keys(initialState(5, 'lilith').map.cells)) cells[key] = { side: 'hive', hold: D(100) };
  cells[LILITH_HEART] = { side: 'shell', hold: D(hold) };
  return advanceTo(army(builtUp(crafted(cells, 100))), 0);
}

/**
 * A hive holding every cell of Propylaia to depth 3 with 6 bees, its clock started at 0, its Writing habit (h1)
 * made and a focus session of `minutes` begun: with no armoury it has no soldiers, so it stalls at depth 4 from the start. (Propylaia sends no husks, so nothing is taken back.)
 */
function stalledFocus(minutes: number): GameState {
  const propylaia = shellById('propylaia');
  const cells: Record<string, Partial<Cell>> = {};
  for (const { key } of mapCells(propylaia)) if (depthOf(propylaia, key) <= 3) cells[key] = { side: 'hive', hold: D(100) };
  return acted(advanceTo(crafted(cells, 6, 'propylaia'), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes, at: 0 });
}

describe('the return report (spec 03, The return report)', () => {
  it('leaves out every line that would read +0', () => {
    // A minute of focus: no ground changes hands, no bee hatches whole, no breather banked; only honey moves.
    const s = acted(advanceTo(focusing(25), MIN), { type: 'endFocus', at: MIN });
    expect(returnReport(s)).toEqual([
      { kind: 'header', name: '1 min of focus', value: '☽ Moon', detail: 'Writing' },
      { kind: 'honey', name: 'Honey', value: expect.stringMatching(/^\+\d/), detail: 'made' },
    ]);
  });

  it('names what changed in an hour-long session, and what the tended hive did by itself (#348)', () => {
    // From a new game on Lilith (seed 0) with the Armoury's Queen power, an armoury and a chandlery, their first bees trained in the session, and a lodge and 2 builders.
    const start = trained(raised(armed(habited()), { armoury: 1, chandlery: 1 }), { builders: 2 });
    const s = acted(advanceTo(acted(start, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 60, at: 0 }), 60 * MIN), { type: 'endFocus', at: 60 * MIN });
    expect(returnReport(s)).toEqual([
      { kind: 'header', name: '60 min of focus', value: '☽ Moon', detail: 'Writing' },
      { kind: 'ground', name: 'Ground', value: '4 → 9', detail: '+8 taken · 3 lost' },
      { kind: 'lostToHusks', name: 'Lost to husks', value: '3', detail: '2,-2 · 2,0 · 2,1' },
      { kind: 'deposits', name: 'Deposits', value: '+1', detail: '×4' },
      { kind: 'honey', name: 'Honey', value: '+20\u2009123', detail: 'made' },
      // 3,600 s at 0.003 bees/s: 10 more, 36 → 46; the lodge, the armoury and the chandlery fill their room, 5 each, and 2 builders stood already.
      { kind: 'bees', name: 'Bees', value: '+10', detail: '46 · trained 3 builders, 5 soldiers, 5 chandlers' },
      { kind: 'levels', name: 'Cells', value: '+36', detail: 'levels raised' },
      { kind: 'wax', name: 'Wax laid', value: '5\u2009809', detail: '10\u2009144 honey · 50% of the honey made' },
      // A surge every 90 s, of more husks as the shell's unrest rises: each takes a wall, and five chandlers with no Queen power fall behind them for an hour untended.
      { kind: 'surges', name: 'Surges', value: '29', detail: '89 husks struck, 86 died on the wax' },
      { kind: 'heart', name: 'Galleria', value: '14 cells to its heart', detail: 'was 16' },
      { kind: 'level', name: '☉ Sun', value: 'level 1', detail: null },
      { kind: 'level', name: '☽ Moon', value: 'level 1', detail: null },
      { kind: 'banked', name: 'Breather banked', value: '12 min', detail: null },
    ]);
  });

  it('counts one cell to the shell’s heart in the singular (#311)', () => {
    // Propylaia (seed 5) held by hand to 2 cells from its heart, the cells beside its heart struck to a hold of 0.01: the first second takes one outright.
    const propylaia = shellById('propylaia');
    const heart = heartOf(propylaia);
    const cells: Record<string, Partial<Cell>> = {};
    for (const { key } of mapCells(propylaia)) {
      const d = distance(propylaia, key, heart);
      if (d >= 2) cells[key] = { side: 'hive', hold: D(100) };
      else if (d === 1) cells[key] = { hold: D(0.01) };
    }
    const s = acted(advanceTo(army(crafted(cells, 12, 'propylaia'), 4), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: null, at: 0 });
    const ended = acted(advanceTo(s, MIN), { type: 'endFocus', at: MIN });
    expect(returnReport(ended).find((l) => l.kind === 'heart')).toEqual({ kind: 'heart', name: 'The Gate', value: '1 cell to its heart', detail: 'was 2' });
  });

  it('names where the front stalled, at the depth of its shallowest front cell', () => {
    const s = acted(advanceTo(stalledFocus(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(returnReport(s).find((l) => l.kind === 'stall')).toEqual({ kind: 'stall', name: 'Stalled', value: '50 min', detail: 'at depth 4' });
  });

  it('caps the stall at the time the report played', () => {
    // Stalled from the start of the first session: the second, 20 minutes long, stalled all of it.
    let s = acted(advanceTo(stalledFocus(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 20, at: 50 * MIN });
    s = acted(advanceTo(s, 70 * MIN), { type: 'endFocus', at: 70 * MIN });
    expect(returnReport(s).find((l) => l.kind === 'stall')).toMatchObject({ value: '20 min', detail: 'at depth 4' });
  });

  it('leaves out a stall whose minutes round to 0', () => {
    // Stalled from the start of the first session: the second runs 20 seconds, all of them stalled.
    let s = acted(advanceTo(stalledFocus(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 20, at: 50 * MIN });
    s = acted(advanceTo(s, 50 * MIN + 20_000), { type: 'endFocus', at: 50 * MIN + 20_000 });
    expect(kinds(s)).not.toContain('stall');
  });

  /** A minute of focus ended, its start rewritten as `from`: trades of ground and deposits that net to nothing are hard to reach by play. */
  const tradedSince = (from: (f: NonNullable<Extract<GameState['report'], { kind: 'session' }>['from']>) => object): GameState => {
    const s = acted(advanceTo(focusing(25), MIN), { type: 'endFocus', at: MIN });
    const r = s.report as Extract<GameState['report'], { kind: 'session' }>;
    return { ...s, report: { ...r, from: { ...r.from!, ...from(r.from!) } } };
  };

  it('shows Ground whenever cells were taken or lost, though the count is unchanged', () => {
    const s = tradedSince((f) => ({ cellsTaken: f.cellsTaken - 2, cellsLost: f.cellsLost - 2 }));
    expect(returnReport(s).find((l) => l.kind === 'ground')).toEqual({ kind: 'ground', name: 'Ground', value: '4 → 4', detail: '+2 taken · 2 lost' });
  });

  it('shows Deposits whenever one was gained or lost, though the count is unchanged', () => {
    const s = tradedSince((f) => ({ deposits: { '4': f.deposits['4'] + 1, '8': f.deposits['8'] - 1 } }));
    expect(returnReport(s).find((l) => l.kind === 'deposits')).toEqual({ kind: 'deposits', name: 'Deposits', value: null, detail: '×8 · ×4 lost' });
  });

  it('puts Lilith falls first when it fell during it, and leaves out the distance to its heart', () => {
    const s = acted(besieged(1), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
    const ended = acted(advanceTo(s, 2 * MIN), { type: 'endFocus', at: 2 * MIN });
    expect(returnReport(ended)[0]).toEqual({ kind: 'falls', name: 'Galleria banished', value: '1 min in', detail: null });
    expect(returnReport(ended)[1]).toEqual({ kind: 'header', name: '2 min of focus', value: '☉ Sun', detail: null });
    expect(kinds(ended)).not.toContain('heart');
  });
});

describe('the report kept until Tend (spec 03, The return report)', () => {
  /** A 50-minute session ended, its report shown and a 10-minute breather banked. */
  const ended = (): GameState => acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });

  it('makes Begin focus and Take breather wait for Tend', () => {
    const s = ended();
    expect(permits(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25 })).toEqual({ waits: 'report' });
    expect(permits(s, { type: 'takeBreather' })).toEqual({ waits: 'report' });
    const tended = acted(s, { type: 'dismiss', at: 50 * MIN });
    expect(tended.report).toBeNull();
    expect(permits(tended, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25 })).toBe(true);
    expect(permits(tended, { type: 'takeBreather' })).toBe(true);
  });

  it('asks the honesty report first: Tend waits for it', () => {
    const owed = acted(advanceTo(hiddenAt(focusing(25), MIN), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });
    expect(permits(owed, { type: 'dismiss' })).toEqual({ waits: 'honesty' });
    expect(permits(acted(owed, { type: 'answerHonesty', working: true, at: 40 * MIN }), { type: 'dismiss' })).toBe(true);
  });
});

describe('away time in the report (spec 03, End of a session)', () => {
  /** Writing for 25 minutes, hidden from the first minute to the 40th: 15 minutes held. */
  const owed = (): GameState => acted(advanceTo(hiddenAt(focusing(25), MIN), 40 * MIN), { type: 'show', at: 40 * MIN }, { type: 'endFocus', at: 40 * MIN });

  it('answered Not working, leaves the hive as it was before the held stretch', () => {
    const atPlan = advanceTo(hiddenAt(focusing(25), MIN), 25 * MIN);
    const s = acted(owed(), { type: 'answerHonesty', working: false, at: 40 * MIN });
    expect(s.hive).toEqual(atPlan.hive);
    expect(s.map).toEqual(atPlan.map);
    expect(s.honey.eq(atPlan.honey)).toBe(true);
    expect(returnReport(s)[0]).toMatchObject({ name: '25 min of focus' });
  });

  it('answered Working, plays the held stretch into the same report', () => {
    const working = acted(owed(), { type: 'answerHonesty', working: true, at: 40 * MIN });
    const visible = acted(advanceTo(focusing(25), 40 * MIN), { type: 'endFocus', at: 40 * MIN });
    expect(working.hive).toEqual(visible.hive);
    expect(returnReport(working)).toEqual(returnReport(visible));
    expect(returnReport(working)[0]).toMatchObject({ name: '40 min of focus' });
  });
});

describe('a breather’s report (spec 03, The return report)', () => {
  /** A 50-minute session ended, its report closed and its 10-minute breather taken at 50 minutes. */
  const breathing = (state: GameState = advanceTo(focusing(50), 50 * MIN)): GameState =>
    acted(state, { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'takeBreather', at: 50 * MIN });

  it('heads its readouts `Breather · 10 min`, and is kept when it ends with the game closed', () => {
    const s = advanceTo(breathing(), 300 * MIN);
    expect(s.session.mode).toBe('tending');
    expect(returnReport(s)[0]).toEqual({ kind: 'header', name: 'Breather', value: '10 min', detail: null });
    expect(kinds(s)).toContain('bees');
    expect(kinds(s)).not.toContain('banked');
  });

  it('counts its time in real minutes: a front stalled all of a 10-minute breather reads 10 min', () => {
    // Stalled from the start of the session; the breather plays 20 minutes of the hive's time at ×2.
    const s = advanceTo(breathing(advanceTo(stalledFocus(50), 50 * MIN)), 60 * MIN);
    expect(returnReport(s).find((l) => l.kind === 'stall')).toMatchObject({ value: '10 min', detail: 'at depth 4' });
  });

  it('shows only its header and the breather banked for a report from an older save', () => {
    const s = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    const { from: _, ...old } = s.report as Extract<GameState['report'], { kind: 'session' }>;
    expect(kinds({ ...s, report: old })).toEqual(['header', 'banked']);
  });
});

describe('planet levels in the report (spec 07, Engine)', () => {
  it('shows a line for each planet whose level rose, ☉ before the habit’s planet', () => {
    // 50 minutes on Writing (☽): both ☉ and ☽ reach level 1 at half an hour.
    const s = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(returnReport(s).filter((l) => l.kind === 'level')).toEqual([
      { kind: 'level', name: '☉ Sun', value: 'level 1', detail: null },
      { kind: 'level', name: '☽ Moon', value: 'level 1', detail: null },
    ]);
  });

  it('never shows one for a breather', () => {
    const s = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'takeBreather', at: 50 * MIN });
    expect(kinds(advanceTo(s, 300 * MIN))).not.toContain('level');
  });

  it('a session that raises no level shows none', () => {
    const s = acted(advanceTo(focusing(25), 20 * MIN), { type: 'endFocus', at: 20 * MIN });
    expect(kinds(s)).not.toContain('level');
  });
});
