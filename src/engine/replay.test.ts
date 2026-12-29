import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { advanceTo, fallReplay, heldAt, hiveReplay, sessionReplay, stretchAt, type GameState } from './engine';
import { army, lastCell, withSecond } from './ground.test-helper';
import { initialState } from './state';
import { heldNow } from './replay';

const MIN = 60_000;
const sorted = (keys: Iterable<string>) => [...keys].sort();

/** `s` played through a focus session of `minutes`, ended. */
const played = (s: GameState, minutes: number): GameState => {
  const begun = acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, minutes * MIN), { type: 'endFocus', at: minutes * MIN });
};

describe('a session played back (#594)', () => {
  it('starts on the ground the session began with, and ends on the ground it left', () => {
    const start = advanceTo(army(initialState(5), 5), 0);
    const s = played(start, 30);
    const replay = sessionReplay(s)!;
    expect(replay.seconds).toBe(30 * 60);
    expect(replay.stretches).toHaveLength(1);
    const [only] = replay.stretches;
    expect(only!.changes.length).toBeGreaterThan(0);
    expect(sorted(only!.held)).toEqual(sorted(heldNow(start)));
    expect(sorted(heldAt(only!, replay.seconds))).toEqual(sorted(heldNow(s)));
    // A cell is held from the moment it was won.
    const { at, cell } = only!.changes[0]!;
    expect(heldAt(only!, at - 0.01).has(cell)).toBe(false);
    expect(heldAt(only!, at).has(cell)).toBe(true);
  });

  it('has none with no report owed, nor from a save that kept no cells', () => {
    expect(sessionReplay(initialState(5))).toBeNull();
    const s = played(army(initialState(5), 5), 30);
    const bare = { ...s, hive: { ...s.hive, changes: s.hive.changes.map(({ step, won }) => ({ step, won })) } };
    expect(sessionReplay(bare)).toBeNull();
    expect(hiveReplay(bare)).toBeNull();
  });
});

describe('a session two hives played (#594, #602)', () => {
  const s = played(withSecond(lastCell(), 'gamaliel'), 10);
  const half = s.report!.half!;

  it('plays the hive whose shell fell, then the one that took over', () => {
    const replay = sessionReplay(s)!;
    expect(replay.stretches.map((x) => x.shell)).toEqual([half.shell, s.ladder.shell]);
    const [first, last] = replay.stretches;
    expect(stretchAt(replay, 0)).toBe(first);
    expect(stretchAt(replay, first!.until)).toBe(last);
    expect(stretchAt(replay, replay.seconds)).toBe(last);
    expect(sorted(heldAt(first!, first!.until))).toEqual(sorted(half.held!));
    expect(sorted(heldAt(last!, replay.seconds))).toEqual(sorted(heldNow(s)));
  });

  it('plays the hive that fell whole, to its heart taken', () => {
    const hive = fallReplay(s)!;
    expect(hive.shell).toBe(half.shell);
    expect(hive.fell).toBe(hive.seconds);
    expect(hive.gained).toBe(half.to.cellsTaken);
    expect(sorted(heldAt(hive.stretches[0]!, hive.seconds))).toEqual(sorted(half.held!));
  });

  it('has neither where an older save kept too little of the first half', () => {
    const { held: _, before: __, ...old } = half;
    const older = { ...s, report: { ...s.report!, half: old } };
    expect(sessionReplay(older)).toBeNull();
    expect(fallReplay(older)).toBeNull();
  });
});

describe('a whole hive played back (#594)', () => {
  it('is on the report only where the shell fell in that session', () => {
    const fell = played(lastCell(), 10);
    expect(fell.report!.half).toBeUndefined();
    expect(fallReplay(fell)?.shell).toBe('lilith');
    expect(fallReplay(played(army(initialState(5), 5), 30))).toBeNull();
  });

  it('starts at the first change kept, where the hive kept too few', () => {
    const s = played(army(initialState(5), 5), 60);
    const whole = hiveReplay(s)!;
    expect(whole.seconds).toBe(whole.played);
    expect(whole.fell).toBeNull();
    const cut = { ...s, hive: { ...s.hive, changes: s.hive.changes.slice(1) } };
    const part = hiveReplay(cut)!;
    expect(part.played).toBe(whole.played);
    expect(part.seconds).toBe(whole.played - s.hive.changes[1]!.step + 1);
    expect(part.stretches[0]!.held.has(s.hive.changes[0]!.cell!)).toBe(true);
  });

  it('has none for a hive on which nothing has changed hands', () => {
    expect(hiveReplay(initialState(5))).toBeNull();
  });
});
