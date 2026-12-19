/** What the bees are seen doing (ADR 0025, Motion): each motion is a step's work landing. */
import { describe, expect, it } from 'vitest';
import { advanceTo, strikes, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { beat, BEAT_MS, beatOf, COIN_SECONDS, coinOf } from './beats';

// Propylaia with 60 bees, two of them builders, in an untimed focus session: soldiers strike 1,1, builders build, workers make honey.
const ground = crafted({}, 60, 'propylaia');
// The clock set at 0, so each second after is a step played.
const playing = advanceTo(acted({ ...ground, hive: { ...ground.hive, builders: 2 } }, { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: null, at: 0 }), 0);
const after = (s: GameState, seconds: number): GameState => advanceTo(s, seconds * 1000);
const mark = (caste: string, post: string, edge: string | null = null) => ({ caste, post, edge, path: [] });

describe('beats (ADR 0025, Motion)', () => {
  it('beats nothing at the first frame, and nothing while no step is played: in tending the map is still', () => {
    const first = beat(null, playing, 0);
    expect([first.struck.size, first.built.size, first.made.size, first.hatched.n]).toEqual([0, 0, 0, 0]);
    // Half a second on: no whole step yet.
    expect(beat(first, after(playing, 0.5), 500)).toBe(first);
    // Tending: the hive is frozen, whatever the wall clock says.
    const tending = advanceTo(acted(ground, { type: 'seeOpening', at: 0 }), 0);
    const still = beat(null, tending, 0);
    expect(beat(still, after(tending, 60), 60_000)).toBe(still);
  });

  it('jabs a line’s soldiers when the cell across their edge loses hold in a step, and no soldier anywhere else', () => {
    const hers = Object.keys(strikes(playing))[0]!;
    const first = beat(null, playing, 0);
    const one = beat(first, after(playing, 1), 1000);
    expect(one.struck.get(hers)).toBe(1);
    expect(beatOf(one, mark('soldier', '0,1', hers))).toBe(1);
    expect(beatOf(one, mark('champion', '0,1', hers))).toBe(1);
    // In the middle, with nothing to strike, and across the edge: still.
    expect(beatOf(one, mark('soldier', '0,1'))).toBe(0);
    expect(beatOf(one, mark('harrier', '0,1'))).toBe(0);
    // Once more a step later; and a mark still on its way does nothing yet.
    const two = beat(one, after(playing, 2), 2000);
    expect(two.struck.get(hers)).toBe(2);
    expect(beatOf(two, { ...mark('soldier', '0,1', hers), path: ['0,1'] })).toBe(0);
  });

  it('taps a builder when work lands on its cell', () => {
    const one = beat(beat(null, playing, 0), after(playing, 1), 1000);
    const built = [...one.built.keys()];
    expect(built.length).toBeGreaterThan(0);
    for (const key of built) expect(after(playing, 1).levels[key]!.work).toBeGreaterThan(playing.levels[key]?.work ?? 0);
    expect(beatOf(one, mark('builder', built[0]!))).toBe(1);
    expect(beatOf(one, mark('builder', '0,0'))).toBe(0);
  });

  it('pulses a worker as its cell makes a coin of honey, and a nurse as a coin of bees hatches, a coin never made in under two seconds', () => {
    expect(COIN_SECONDS).toBe(2);
    // A coin is 1, or the least power of ten that takes two seconds to make.
    expect([0.05, 0.5, 0.6, 5, 5.1, 300].map(coinOf)).toEqual([1, 1, 10, 10, 100, 1000]);
    let b = beat(null, playing, 0);
    let s = playing;
    const seen: number[] = [];
    for (let t = 1; t <= 900; t++) {
      s = after(s, t);
      const next = beat(b, s, t * 1000);
      for (const [key, c] of next.made) if (c.n > (b.made.get(key)?.n ?? 0)) seen.push(t);
      b = next;
    }
    // Honey was made, so workers pulsed, on some steps and not on every one.
    expect(seen.length).toBeGreaterThan(0);
    expect(new Set(seen).size).toBeLessThan(900);
    const worked = [...b.made].find(([, c]) => c.n > 0)![0];
    expect(beatOf(b, mark('worker', worked))).toBe(b.made.get(worked)!.n);
    // Bees hatched in a quarter of an hour, so the nurses' count went up, by less than one a bee.
    expect(s.hive.tally.hatched).toBeGreaterThan(0);
    expect(b.hatched.n).toBeGreaterThan(0);
    expect(b.hatched.n).toBeLessThanOrEqual(s.hive.tally.hatched);
    expect(beatOf(b, mark('nurse', '0,0'))).toBe(b.hatched.n);
  });

  it('is slowed to a beat that can be read: a hive played faster than the clock beats no sooner than BEAT_MS apart', () => {
    const first = beat(null, playing, 0);
    const one = beat(first, after(playing, 1), 1000);
    // Thirty steps in the next 100 ms of wall time: no beat yet.
    expect(beat(one, after(playing, 31), 1100)).toBe(one);
    // At BEAT_MS after the last, one beat for all of them.
    const hers = Object.keys(strikes(playing))[0]!;
    const next = beat(one, after(playing, 31), 1000 + BEAT_MS);
    expect(next.struck.get(hers)).toBe(2);
  });
});
