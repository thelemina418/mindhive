import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { advanceTo, initialState, returnReport, sessionCells, sessionRun, sessionTicks, type GameState } from './engine';

const MIN = 60_000;

const seen = (): GameState => acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
/** A session of `minutes` planned (null: untimed), begun at 0 and `played` minutes in. */
const inFocus = (minutes: number | null, played: number): GameState => advanceTo(acted(seen(), { type: 'beginFocus', habit: null, minutes, at: 0 }), played * MIN);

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
