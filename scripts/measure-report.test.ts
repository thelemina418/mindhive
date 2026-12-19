import { describe, expect, it } from 'vitest';
import { failureLine, report } from './measure-report';
import type { Checked, Failure } from './measure-record';

const run = { minutes: 10, speed: 30, seed: 5 };
const passed: Checked = { frames: 1185, ms: 20_004, played: 600_120, dots: 9, struck: 4, failures: [] };
const jump: Failure = { kind: 'jump', frame: 412, ms: 6_950, dot: '3', from: { id: '3', at: '0,0', x: 0, y: 0 }, to: { id: '3', at: '3,0', x: 51.96, y: 0 }, cells: 3, units: 51.96 };
const unnotched: Failure = { kind: 'unnotched', frame: 90, ms: 1_500.4, cell: '2,-1', firstStruck: 88, frames: 31 };

describe('the recording’s report (#233)', () => {
  it('says what a dot that jumped did: the frame, the dot, and where it was and is', () => {
    expect(failureLine(jump)).toBe('frame 412 (6.95 s): mark 3 jumped 3 cells, 0,0 → 3,0, drawn 51.96 map units from where it was (one cell is 17.32)');
  });

  it('says so when a dot was drawn far off but its cell moved one or none', () => {
    const drawn: Failure = { ...jump, to: { ...jump.to, at: '0,0' }, cells: 0, units: 86.6 };
    expect(failureLine(drawn)).toBe('frame 412 (6.95 s): mark 3 at 0,0 was drawn 86.6 map units from where it was (one cell is 17.32)');
  });

  it('says which struck cell drew no trace of the strike, since which frame it is struck, and in how many frames it drew none', () => {
    expect(failureLine(unnotched)).toBe('frame 90 (1.50 s): cell 2,-1 is struck (since frame 88) but drew no trace of the strike, in 31 frames');
    expect(failureLine({ ...unnotched, frames: 1 })).toBe('frame 90 (1.50 s): cell 2,-1 is struck (since frame 88) but drew no trace of the strike, in 1 frame');
  });

  it('says why a recording too thin to judge failed', () => {
    expect(failureLine({ kind: 'empty', why: 'only 1 frame was recorded' })).toBe('only 1 frame was recorded');
  });

  it('heads a pass with what was played and seen, and nothing more', () => {
    expect(report(passed, run)).toEqual({
      ok: true,
      text: 'measure: recorded 10 minutes of play at ×30 from seed 5 (the game played 10.0): 1185 frames over 20.00 s, 9 bee marks, 4 cells struck.\nmeasure: passed. No bee mark moved more than one cell between frames; every struck cell drew the strike’s trace from its first frame.',
    });
  });

  it('names the nurses hatched when the run had them', () => {
    expect(report(passed, { ...run, shell: 'ghagsheblah', standing: 'nurse' }).text).toMatch(/^measure: recorded 10 minutes of play at ×30 from seed 5 on ghagsheblah with nurses hatched \(/);
  });

  it('names a nectary standing when the run had one', () => {
    expect(report(passed, { ...run, standing: 'nectary' }).text).toMatch(/^measure: recorded 10 minutes of play at ×30 from seed 5 with a nectary standing \(/);
  });

  it('names the shell and an armoury standing when the run had them', () => {
    expect(report(passed, { ...run, shell: 'ghagsheblah', standing: 'armoury' }).text).toMatch(/^measure: recorded 10 minutes of play at ×30 from seed 5 on ghagsheblah with an armoury standing \(/);
  });

  it('lists the failures, counting them, and cuts a long list after 20', () => {
    const r = report({ ...passed, failures: [jump, unnotched] }, run);
    expect(r.ok).toBe(false);
    expect(r.text.split('\n').slice(1)).toEqual(['measure: FAILED, 2 failures:', `  ${failureLine(jump)}`, `  ${failureLine(unnotched)}`]);
    const many = report({ ...passed, failures: Array.from({ length: 25 }, () => jump) }, run).text.split('\n');
    expect(many).toHaveLength(2 + 20 + 1);
    expect(many.at(-1)).toBe('  … and 5 more');
  });
});
