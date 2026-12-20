import { describe, expect, it } from 'vitest';
import { advanceTo, depthOf, distance, heartOf, initialState, mapCells, permits, returnReport, shellById, type Cell, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited, hiddenAt } from './cadence.test-helper';
import { builtUp, crafted, LILITH_HEART } from './ground.test-helper';
import { focusingPlaced } from './saved.test-helper';

const MIN = 60_000;

/** The report's lines by kind, in order. */
const kinds = (s: GameState) => returnReport(s).map((l) => l.kind);

/** A game whose hive holds every cell but Lilith's heart, at `hold`, its clock started at 0. */
function besieged(hold: number): GameState {
  const cells: Record<string, Partial<Cell>> = {};
  for (const key of Object.keys(initialState(5, 'lilith').map.cells)) cells[key] = { side: 'hive', hold: D(100) };
  cells[LILITH_HEART] = { side: 'shell', hold: D(hold) };
  return advanceTo(builtUp(crafted(cells, 100)), 0);
}

/**
 * A hive holding every cell of Propylaia to depth 3 with 6 bees, its clock started at 0, its Writing habit (h1)
 * made and a focus session of `minutes` begun: its few soldiers strike far short of what her depth-4
 * cells recover, so it stalls at depth 4 from the start. (Propylaia sends no husks, so nothing is taken back.)
 */
function stalledFocus(minutes: number): GameState {
  const propylaia = shellById('propylaia');
  const cells: Record<string, Partial<Cell>> = {};
  for (const { key } of mapCells(propylaia)) if (depthOf(propylaia, key) <= 3) cells[key] = { side: 'hive', hold: D(100) };
  return acted(advanceTo(crafted(cells, 6, 'propylaia'), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', habit: 'h1', minutes, at: 0 });
}

describe('the return report (spec 03, The return report)', () => {
  it('leaves out every line that would read +0', () => {
    // A minute of focus: no ground changes hands, no bee hatches whole, no breather banked; only honey moves.
    const s = acted(advanceTo(focusing(25), MIN), { type: 'endFocus', at: MIN });
    expect(returnReport(s)).toEqual([
      { kind: 'header', name: '1 min of focus', value: 'Writing', detail: null },
      { kind: 'honey', name: 'Honey', value: expect.stringMatching(/^\+\d/), detail: 'made' },
    ]);
  });

  it('names what changed in an hour-long session, and what the tended hive did by itself (#348)', () => {
    // From a new game on Lilith (seed 0) her holds are as played (#344): 4 soldiers take 6 cells in an hour, one of them a ×4 deposit, and the front comes 2 cells nearer her heart.
    // Nothing placed (#442: the comb it had on 0,1 is a deposit's own now, and plain ground has none).
    const s = acted(advanceTo(focusingPlaced(habited(), [], 60), 60 * MIN), { type: 'endFocus', at: 60 * MIN });
    expect(returnReport(s)).toEqual([
      { kind: 'header', name: '60 min of focus', value: 'Writing', detail: null },
      { kind: 'ground', name: 'Ground', value: '4 → 10', detail: '+6 taken' },
      { kind: 'deposits', name: 'Deposits', value: '+1', detail: '×4' },
      { kind: 'honey', name: 'Honey', value: '+5\u2009072', detail: 'made' },
      // 3,600 s at 1/300 bees/s: 12 more, 12 → 24; the builders want all their room, 4, and had 2.
      { kind: 'bees', name: 'Bees', value: '+12', detail: '24 · 2 builders · 10 workers and soldiers' },
      { kind: 'levels', name: 'Levels', value: '+18', detail: 'cells built up' },
      { kind: 'wax', name: 'Wax laid', value: '2\u2009086', detail: null },
      { kind: 'scaffolds', name: 'Scaffolds', value: '21 raised', detail: '779 honey · 15% of the honey made' },
      // A husk every 240 s and quicker as her alarm rises: each takes about a wall, and every cell has the wax for it.
      { kind: 'husks', name: 'Her husks', value: '15 came', detail: '15 died on the wax' },
      { kind: 'wallsEmptied', name: 'Walls emptied', value: '15', detail: 'by her husks' },
      { kind: 'heart', name: 'Lilith', value: '14 cells to her heart', detail: 'was 16' },
      { kind: 'level', name: '☉ Sun', value: 'level 1', detail: null },
      { kind: 'level', name: '☽ Moon', value: 'level 1', detail: null },
      { kind: 'banked', name: 'Breather banked', value: '12 min', detail: null },
    ]);
  });

  it('counts one cell to her heart in the singular (#311)', () => {
    // Propylaia (seed 5) held by hand to 2 cells from her heart, the cells beside her heart struck to a hold of 0.01: the first second takes one outright.
    const propylaia = shellById('propylaia');
    const heart = heartOf(propylaia);
    const cells: Record<string, Partial<Cell>> = {};
    for (const { key } of mapCells(propylaia)) {
      const d = distance(propylaia, key, heart);
      if (d >= 2) cells[key] = { side: 'hive', hold: D(100) };
      else if (d === 1) cells[key] = { hold: D(0.01) };
    }
    const s = acted(advanceTo(crafted(cells, 12, 'propylaia'), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
    const ended = acted(advanceTo(s, MIN), { type: 'endFocus', at: MIN });
    expect(returnReport(ended).find((l) => l.kind === 'heart')).toEqual({ kind: 'heart', name: 'Propylaia', value: '1 cell to her heart', detail: 'was 2' });
  });

  it('names where the front stalled, at the depth of its shallowest front cell', () => {
    const s = acted(advanceTo(stalledFocus(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(returnReport(s).find((l) => l.kind === 'stall')).toEqual({ kind: 'stall', name: 'Stalled', value: '50 min', detail: 'at depth 4' });
  });

  it('caps the stall at the time the report played', () => {
    // Stalled from the start of the first session: the second, 20 minutes long, stalled all of it.
    let s = acted(advanceTo(stalledFocus(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'beginFocus', habit: 'h1', minutes: 20, at: 50 * MIN });
    s = acted(advanceTo(s, 70 * MIN), { type: 'endFocus', at: 70 * MIN });
    expect(returnReport(s).find((l) => l.kind === 'stall')).toMatchObject({ value: '20 min', detail: 'at depth 4' });
  });

  it('leaves out a stall whose minutes round to 0', () => {
    // Stalled from the start of the first session: the second runs 20 seconds, all of them stalled.
    let s = acted(advanceTo(stalledFocus(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'beginFocus', habit: 'h1', minutes: 20, at: 50 * MIN });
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

  it('puts Lilith falls first when she fell during it, and leaves out the distance to her heart', () => {
    const s = acted(besieged(1), { type: 'beginFocus', habit: null, minutes: 25, at: 0 });
    const ended = acted(advanceTo(s, 2 * MIN), { type: 'endFocus', at: 2 * MIN });
    expect(returnReport(ended)[0]).toEqual({ kind: 'falls', name: 'Lilith falls', value: '1 min in', detail: null });
    expect(returnReport(ended)[1]).toEqual({ kind: 'header', name: '2 min of focus', value: null, detail: null });
    expect(kinds(ended)).not.toContain('heart');
  });
});

describe('the report kept until Tend (spec 03, The return report)', () => {
  /** A 50-minute session ended, its report shown and a 10-minute breather banked. */
  const ended = (): GameState => acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });

  it('makes Begin focus and Take breather wait for Tend', () => {
    const s = ended();
    expect(permits(s, { type: 'beginFocus', habit: 'h1', minutes: 25 })).toEqual({ waits: 'report' });
    expect(permits(s, { type: 'takeBreather' })).toEqual({ waits: 'report' });
    const tended = acted(s, { type: 'dismiss', at: 50 * MIN });
    expect(tended.report).toBeNull();
    expect(permits(tended, { type: 'beginFocus', habit: 'h1', minutes: 25 })).toBe(true);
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

  it('names the option a level grants', () => {
    // ☉ ten minutes short of level 3 (5.5 hours) before a 25-minute session: spread, as hours of play are slow to reach.
    const start = { ...habited(), planetTime: { Sun: 5.5 * 3600 - 10 * 60, Moon: 3 * 3600 } };
    const s = acted(advanceTo(acted(start, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }), 25 * MIN), { type: 'endFocus', at: 25 * MIN });
    expect(returnReport(s).filter((l) => l.kind === 'level')).toEqual([{ kind: 'level', name: '☉ Sun', value: 'level 3', detail: 'propolis +1' }]);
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
