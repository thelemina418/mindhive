import { describe, expect, it } from 'vitest';
import { check as checkPlayed, type Frame } from './measure-record';

/** Checks `frames` as if the game played what was asked. */
const check = (frames: readonly Frame[]) => checkPlayed(frames, { asked: 600_000, played: 600_000 });

/** A frame at `ms` with dots `[id, at, x, y]` and struck cells `[cell, notches drawn]`. */
const frame = (ms: number, dots: [string, string, number, number][], struck: [string, number][] = [['1,0', 1]]): Frame => ({
  ms,
  dots: dots.map(([id, at, x, y]) => ({ id, at, x, y })),
  struck: struck.map(([cell, notches]) => ({ cell, notches })),
});

describe('the recording’s checks (#233)', () => {
  it('passes dots that travel a little each frame, counting what it saw', () => {
    const frames = [frame(0, [['0', '0,0', 0, 0]]), frame(16, [['0', '0,0', 1, 0], ['1', '0,0', 0, 0]]), frame(33, [['0', '1,0', 9, 0]], [['2,0', 2]])];
    expect(check(frames)).toEqual({ frames: 3, ms: 33, played: 600_000, dots: 2, struck: 2, failures: [] });
  });

  it('fails a dot whose cell is more than one cell from the last frame’s', () => {
    const frames = [frame(0, [['7', '0,0', 0, 0]]), frame(16, [['7', '2,0', 1, 0]])];
    expect(check(frames).failures).toEqual([{ kind: 'jump', frame: 1, ms: 16, dot: '7', from: { id: '7', at: '0,0', x: 0, y: 0 }, to: { id: '7', at: '2,0', x: 1, y: 0 }, cells: 2, units: 1 }]);
  });

  it('fails a dot drawn more than one cell’s width (√3 R) from where it was, even when its cell did not change', () => {
    const near = check([frame(0, [['7', '0,0', 0, 0]]), frame(16, [['7', '0,0', 17.3, 0]])]);
    expect(near.failures).toEqual([]);
    const far = check([frame(0, [['7', '0,0', 0, 0]]), frame(16, [['7', '0,0', 30, 40]])]);
    expect(far.failures).toMatchObject([{ kind: 'jump', dot: '7', cells: 0, units: 50 }]);
  });

  it('does not count a dot hatched or gone between frames as a jump', () => {
    expect(check([frame(0, [['1', '5,0', 50, 0]]), frame(16, [['2', '0,0', 0, 0]])]).failures).toEqual([]);
  });

  it('fails a struck cell drawn without notches once: the first frame it was, since when it was struck, and in how many frames', () => {
    const frames = [frame(0, [], [['1,0', 1]]), frame(16, [], [['1,0', 1], ['2,0', 0]]), frame(33, [], [['2,0', 0]]), frame(50, [], [['2,0', 1], ['1,0', 0]])];
    expect(check(frames).failures).toEqual([
      { kind: 'unnotched', frame: 1, ms: 16, cell: '2,0', firstStruck: 1, frames: 2 },
      { kind: 'unnotched', frame: 3, ms: 50, cell: '1,0', firstStruck: 0, frames: 1 },
    ]);
  });

  it('lists jumps and unnotched cells together in frame order', () => {
    const frames = [frame(0, [['7', '0,0', 0, 0]], [['1,0', 1]]), frame(16, [['7', '0,0', 0, 0]], [['1,0', 0]]), frame(33, [['7', '3,0', 52, 0]])];
    expect(check(frames).failures.map((f) => f.kind)).toEqual(['unnotched', 'jump']);
  });

  it('fails a recording that saw too little to judge: under two frames, or nothing struck', () => {
    expect(check([frame(0, [])]).failures).toEqual([{ kind: 'empty', why: 'only 1 frame was recorded' }]);
    expect(check([frame(0, [], []), frame(16, [], [])]).failures).toEqual([{ kind: 'empty', why: 'no cell was struck, so the notches went unchecked' }]);
  });

  it('fails a recording whose game played under 90% of the time asked: ?speed= was not live', () => {
    const frames = [frame(0, []), frame(16, [])];
    expect(checkPlayed(frames, { asked: 600_000, played: 540_000 }).failures).toEqual([]);
    expect(checkPlayed(frames, { asked: 600_000, played: 20_000 }).failures).toEqual([{ kind: 'empty', why: 'the game played 0.3 minutes of the 10 asked: ?speed= was not live (is this a development build?)' }]);
    expect(checkPlayed(frames, { asked: 600_000, played: NaN }).failures).toEqual([{ kind: 'empty', why: 'no save was read, so how long the game played is unknown' }]);
  });
});
