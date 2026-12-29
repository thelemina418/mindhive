import { describe, expect, it } from 'vitest';
import { advanceTo, frontWalls, unrestReadout, between, nextBee, secondsAhead, stepAhead, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { D } from './num';
import { armed, crafted, trained } from './ground.test-helper';

/** Lilith's ground with bees at every post and ground beside it to strike, in a focus session with nothing carried. */
const focusing = (): GameState => {
  const ground = crafted({ '2,0': { side: 'hive' }, '2,-1': { side: 'hive' } }, 60, 'lilith');
  const s = armed(trained({ ...ground, openingSeen: true, honey: D(500) }, { nurses: 0, builders: 2, soldiers: 20, chandlers: 0 }));
  return acted(advanceTo(s, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
};
const breathing = (): GameState => acted(advanceTo({ ...acted(focusing(), { type: 'endFocus', at: 0 }), report: null, banked: 600 }, 0), { type: 'takeBreather', at: 0 });
const at = (s: GameState, ms: number) => between(advanceTo(s, ms), stepAhead(advanceTo(s, ms)))!;

describe('the totals between the hive’s steps (spec 02, Between steps; #528)', () => {
  it('runs the honey on evenly, and lands on what the step makes', () => {
    const s = focusing();
    const [from, to] = [s.honey.toNumber(), advanceTo(s, 1000).honey.toNumber()];
    expect(to).toBeGreaterThan(from);
    expect(at(s, 0).honey.toNumber()).toBeCloseTo(from, 9);
    expect(at(s, 250).honey.toNumber()).toBeCloseTo(from + (to - from) / 4, 9);
    expect(at(s, 999).honey.toNumber()).toBeLessThanOrEqual(to);
    expect(at(s, 1000).honey.toNumber()).toBeCloseTo(to, 9);
  });

  it('runs on a cell’s hold and the work toward a cell’s level', () => {
    const s = focusing();
    const on = advanceTo(s, 1000);
    const worn = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell' && on.map.cells[k]!.hold.lt(s.map.cells[k]!.hold))!;
    const half = (a: number, b: number) => (a + b) / 2;
    expect(at(s, 500).hold(worn).toNumber()).toBeCloseTo(half(s.map.cells[worn]!.hold.toNumber(), on.map.cells[worn]!.hold.toNumber()), 6);
    const raised = Object.keys(on.levels).find((k) => on.levels[k]!.work > (s.levels[k]?.work ?? 0))!;
    expect(at(s, 500).work(raised)).toBeCloseTo(half(s.levels[raised]?.work ?? 0, on.levels[raised]!.work), 6);
  });

  it('runs on the wall being laid, and keeps one struck down until the step', () => {
    const s = trained(focusing(), { nurses: 0, builders: 2, soldiers: 20, chandlers: 8 });
    const now = (state: GameState, key: string) => { const w = frontWalls(state).find((f) => f.key === key)!; return w.full + (w.part ?? 0); };
    const on = advanceTo(s, 1000);
    const laid = frontWalls(s).map((w) => w.key).find((k) => now(on, k) > now(s, k))!;
    expect(at(s, 500).walls(laid)).toBeCloseTo((now(s, laid) + now(on, laid)) / 2, 6);
    expect(at(s, 500).walls('0,0')).toBeNull();
  });

  it('is never behind the total before it, through a session', () => {
    let last = 0;
    for (let ms = 0; ms <= 20_000; ms += 130) {
      const now = at(focusing(), ms).honey.toNumber();
      expect(now).toBeGreaterThanOrEqual(last - 1e-9);
      last = now;
    }
  });

  it('has none in tending, where the hive is still', () => {
    const s = acted(focusing(), { type: 'endFocus', at: 0 });
    expect(stepAhead(s)).toBeNull();
    expect(between(s, null)).toBeNull();
  });
});

describe('times ahead in a breather (spec 03, Breather; #528)', () => {
  it('lose one second a second there, as in focus', () => {
    for (const s of [focusing(), breathing()]) {
      const due = (ms: number) => unrestReadout(advanceTo(s, ms))!.due;
      for (const ms of [500, 1000, 1300, 5000]) expect(due(0) - due(ms), `${s.session.mode} ${ms}`).toBeCloseTo(ms / 1000, 2);
    }
  });

  it('are half as long as in focus, as the hive plays twice as fast', () => {
    expect(secondsAhead(focusing(), 100)).toBe(100);
    expect(secondsAhead(breathing(), 100)).toBe(50);
    expect(nextBee(breathing())!.seconds).toBeCloseTo(nextBee(focusing())!.seconds / 2, 6);
    expect(nextBee(breathing())!.grown).toBeCloseTo(nextBee(focusing())!.grown, 6);
  });
});
