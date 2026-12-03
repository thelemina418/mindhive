import { describe, expect, it } from 'vitest';
import { parseArgs } from './measure-args';

const NAMES = ['nigredo', 'citrinitas'];

describe('npm run measure’s arguments (#147)', () => {
  it('reads a fixture, every viewport in order and a screenshot directory', () => {
    expect(parseArgs(['--state', 'citrinitas', '--viewport', '848x1068', '--viewport', '720x900', '--screenshot', 'shots'], NAMES)).toEqual({
      ok: true,
      state: 'citrinitas',
      viewports: [
        { width: 848, height: 1068 },
        { width: 720, height: 900 },
      ],
      screenshot: 'shots',
      select: null,
    });
  });

  it('takes no screenshot unless asked', () => {
    expect(parseArgs(['--state', 'nigredo', '--viewport', '1280x800'], NAMES)).toEqual({ ok: true, state: 'nigredo', viewports: [{ width: 1280, height: 800 }], screenshot: null, select: null });
  });

  it('reads a cell to select first, as q,r', () => {
    const r = parseArgs(['--state', 'nigredo', '--viewport', '1280x800', '--select', '-1,2'], NAMES);
    expect(r.ok && r.select).toBe('-1,2');
    expect(parseArgs(['--state', 'nigredo', '--viewport', '1280x800', '--select', 'heart'], NAMES).ok).toBe(false);
  });

  it('refuses an unknown fixture, naming the valid ones', () => {
    const r = parseArgs(['--state', 'albedo', '--viewport', '1280x800'], NAMES);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/albedo.*nigredo, citrinitas/s);
  });

  it.each(['1280', '1280x', 'x800', '0x800', '1280×800', '12.5x800', '-1x800'])('refuses the viewport %s, naming the fixtures too', (v) => {
    const r = parseArgs(['--state', 'nigredo', '--viewport', v], NAMES);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(v);
    if (!r.ok) expect(r.error).toContain('nigredo, citrinitas');
  });

  it('refuses a missing fixture, no viewport, a flag with no value and an unknown flag', () => {
    for (const argv of [['--viewport', '1280x800'], ['--state', 'nigredo'], ['--state', 'nigredo', '--viewport'], ['--state', 'nigredo', '--viewport', '1280x800', '--zoom', '2']]) {
      expect(parseArgs(argv, NAMES).ok, argv.join(' ')).toBe(false);
    }
  });
});
