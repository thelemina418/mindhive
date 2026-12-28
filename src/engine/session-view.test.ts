import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { advanceTo, fallen, initialState, reportRun, returnReport, sessionCells, sessionFall, sessionRun, sessionTicks, type GameState } from './engine';
import { army, lastCell, withSecond } from './ground.test-helper';

const MIN = 60_000;

/** A new game with an armoury and its 5 soldiers, its Opening seen. */
const seen = (): GameState => acted(advanceTo(army(initialState(5), 5), 0), { type: 'seeOpening', at: 0 });
/** A session of `minutes` planned (null: untimed), begun at 0 and `played` minutes in. */
const inFocus = (minutes: number | null, played: number): GameState => advanceTo(acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes, at: 0 }), played * MIN);

describe('the cells a session has gained and lost (#370, #386)', () => {
  it('reads 0 and 0 as the session begins', () => {
    expect(sessionCells(inFocus(25, 0))).toEqual({ gained: 0, lost: 0 });
  });

  it('counts as the return report will: the cells taken', () => {
    const playing = inFocus(null, 30);
    const { gained } = sessionCells(playing);
    expect(gained).toBeGreaterThan(0);
    // `Ground · 4 → 6 · +2 taken`.
    const report = returnReport(acted(playing, { type: 'endFocus', at: 30 * MIN }));
    expect(report.find((l) => l.kind === 'ground')?.detail).toBe(`+${gained} taken`);
  });

  it('counts a breather from when it was taken, not from the session before it', () => {
    const playing = inFocus(null, 30);
    expect(sessionCells(playing).gained).toBeGreaterThan(0);
    const ended = acted(playing, { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
    expect(sessionCells(acted(ended, { type: 'takeBreather', at: 30 * MIN }))).toEqual({ gained: 0, lost: 0 });
  });

  it('reads 0 in tending, where no session runs', () => {
    expect(sessionCells(seen())).toEqual({ gained: 0, lost: 0 });
  });
});

describe('how far a session has run of its length (#370)', () => {
  it('runs from 0 to 1 over a planned session, and stays full in overrun', () => {
    expect(sessionRun(inFocus(25, 0))).toBe(0);
    expect(sessionRun(inFocus(25, 10))).toBeCloseTo(0.4, 5);
    const over = inFocus(25, 28);
    expect(over.session.mode).toBe('focus');
    expect(sessionRun(over)).toBe(1);
  });

  it('has no length to run in an untimed session, nor in tending', () => {
    expect(sessionRun(inFocus(null, 10))).toBeNull();
    expect(sessionRun(seen())).toBeNull();
  });

  it('runs over a breather’s length', () => {
    const ended = acted(inFocus(null, 30), { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
    const breathing = acted(ended, { type: 'takeBreather', at: 30 * MIN });
    expect(sessionRun(breathing)).toBe(0);
    const half = advanceTo(breathing, 30 * MIN + (breathing.breather!.length / 2) * 1000);
    expect(sessionRun(half)).toBeCloseTo(0.5, 5);
  });
});

describe('the ticks on the session’s line (ADR 0025, Won and lost)', () => {
  it('has one for each cell gained or lost this session, each where the run stood, from the hive’s kept changes', () => {
    const playing = inFocus(null, 30);
    const ticks = sessionTicks(playing);
    expect(ticks.filter((t) => t.won)).toHaveLength(sessionCells(playing).gained);
    for (const t of ticks) {
      expect(t.at).toBeGreaterThan(0);
      expect(t.at).toBeLessThanOrEqual(30 * 60);
    }
    // In order along the line.
    expect(ticks.map((t) => t.at)).toEqual([...ticks.map((t) => t.at)].sort((a, b) => a - b));
  });

  it('has none in tending, and none of the session before a breather', () => {
    const playing = inFocus(null, 30);
    const ended = acted(playing, { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
    expect(sessionTicks(ended)).toEqual([]);
    expect(sessionTicks(acted(ended, { type: 'takeBreather', at: 30 * MIN }))).toEqual([]);
  });

  it('places a change in a breather by its share of the steps played, so the faster play lands on the breather’s own clock', () => {
    const playing = inFocus(null, 30);
    const ended = acted(playing, { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
    const taken = acted(ended, { type: 'takeBreather', at: 30 * MIN });
    const later = advanceTo(taken, 30 * MIN + 4 * MIN);
    const from = later.session.from!;
    const steps = later.hive.played - from.played;
    // A change kept at the step halfway through the breather's play stands halfway through its elapsed time.
    const half: GameState = { ...later, hive: { ...later.hive, changes: [...later.hive.changes, { step: from.played + steps / 2, won: true }] } };
    const tick = sessionTicks(half).at(-1)!;
    expect(tick.at).toBeCloseTo(later.breather!.elapsed / 2, 5);
  });
});

describe('a tick stands still (#512)', () => {
  it('is where it was dropped at every moment after, within a second as across them', () => {
    const at = (ms: number) => sessionTicks(advanceTo(inFocus(50, 30), 30 * MIN + ms));
    const dropped = at(0);
    expect(dropped.length).toBeGreaterThan(0);
    for (const ms of [16, 400, 984, 1000, 1016, 7300]) expect(at(ms).slice(0, dropped.length)).toEqual(dropped);
  });
});

describe('the run the return report draws (#512)', () => {
  it('is the session whole: its length, and every change where the line had it', () => {
    const playing = inFocus(25, 20);
    const run = reportRun(acted(playing, { type: 'endFocus', at: 20 * MIN }))!;
    expect(run.seconds).toBeCloseTo(20 * 60, 5);
    expect(run.ticks).toEqual(sessionTicks(playing));
    expect({ gained: run.gained, lost: run.lost }).toEqual(sessionCells(playing));
    expect(run.falls).toEqual([]);
    expect(reportRun(playing)).toBeNull();
  });

  it('is on a breather’s own clock', () => {
    const ended = acted(inFocus(null, 30), { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
    const breathing = advanceTo(acted(ended, { type: 'takeBreather', at: 30 * MIN }), 34 * MIN);
    const run = reportRun(acted(breathing, { type: 'endBreather', at: 34 * MIN }))!;
    expect(run.seconds).toBeCloseTo(4 * 60, 5);
    expect(run.ticks).toEqual(sessionTicks(breathing));
  });

  it('keeps the half of a hive whose shell fell with another at rest: its cells, its fall, then the other’s (#602)', () => {
    const start = advanceTo(withSecond(lastCell('gamaliel'), 'samael'), 0);
    const playing = advanceTo(acted(start, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 }), 20 * MIN);
    const { half } = playing.session;
    expect(playing.ladder.shell).toBe('samael');
    const fell = half!.to.played - half!.from.played;
    expect(sessionFall(playing)).toBe(fell);
    // The shell's last cell stands on the line at its fall, and points to no cell, as it is not on this map.
    expect(sessionTicks(playing)[0]).toEqual({ step: half!.to.played, won: true, at: fell });
    expect(sessionTicks(playing).slice(1).every((t) => t.at > fell && t.cell !== undefined)).toBe(true);
    const run = reportRun(acted(playing, { type: 'endFocus', at: 20 * MIN }))!;
    expect(run.falls).toEqual([fell]);
    expect(run.seconds).toBeCloseTo(20 * 60, 5);
    expect(run.gained).toBe(sessionCells(playing).gained);
  });
});

describe('the fall on the session’s line (#400, The fall is announced)', () => {
  /** One cell from Gamaliel's heart, nothing marked, focused from 0 and `minutes` in. */
  const falling = (minutes: number): GameState => advanceTo(acted(advanceTo(lastCell('gamaliel'), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 }), minutes * MIN);

  it('stands where the shell’s heart was taken, and stays there, with the ticks, as the session runs on', () => {
    const fell = falling(2);
    expect(fallen(fell)).toBe(true);
    const at = sessionFall(fell)!;
    // In focus a step is a second: the fall stands at the steps played to it.
    expect(at).toBe(fell.hive.fellAt! - fell.session.from!.played);
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(2 * 60);
    const later = falling(20);
    expect(sessionFall(later)).toBe(at);
    expect(sessionTicks(later)).toEqual(sessionTicks(fell));
    // The heart's own change is the last tick, at the fall.
    expect(sessionTicks(later).at(-1)).toMatchObject({ won: true, at });
  });

  it('is not on the line of a session begun after the fall, nor in tending, nor while the shell stands', () => {
    const ended = acted(falling(2), { type: 'endFocus', at: 2 * MIN }, { type: 'dismiss', at: 2 * MIN });
    expect(sessionFall(ended)).toBeNull();
    expect(sessionFall(acted(ended, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 2 * MIN }))).toBeNull();
    expect(sessionFall(inFocus(null, 30))).toBeNull();
  });
});
