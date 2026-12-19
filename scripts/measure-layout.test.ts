import { describe, expect, it } from 'vitest';
import { checkLayout, honeyDigits, layoutReport, REGIONS, type Box, type Sample } from './measure-layout';

const box = (x: number, y: number, width = 100, height = 20): Box => ({ x, y, width, height });
/** Every region at its own place, as in a still screen. */
const still = (): Record<string, Box> => Object.fromEntries(REGIONS.map((r, i) => [r.name, box(0, i * 30)]));
const sample = (step: string, ms: number, honey: string, change: Record<string, Box | null> = {}): Sample => ({ step, ms, honey, boxes: { ...still(), ...change } });

describe('the layout check (#299)', () => {
  it('counts the digits of the honey’s stored amount, not its rate', () => {
    expect(honeyDigits('0 · +2.1/s')).toBe(1);
    expect(honeyDigits('1 204 · +12.0/s')).toBe(4);
    expect(honeyDigits('1.23e45 · +1.23e45/s')).toBe(5);
  });

  it('passes a still screen whose honey gained a digit, within half a pixel', () => {
    const checked = checkLayout([sample('tending', 0, '9 · +1.0/s'), sample('focus', 100, '10 · +1.0/s', { map: box(0.4, 150, 100.3, 20) })]);
    expect(checked.shifts).toEqual([]);
    expect(checked.empty).toBeNull();
    expect(checked.honey).toEqual({ from: '9', to: '10' });
    expect(layoutReport(checked, { speed: 30, seed: 5 }).ok).toBe(true);
  });

  it('names each region that moved, resized or went missing, once per step, at its first frame, counting the frames', () => {
    const checked = checkLayout([
      sample('tending', 0, '9 · +1.0/s'),
      sample('focus', 100, '9 · +1.0/s', { Inspector: null }),
      sample('focus', 116, '10 · +1.0/s', { Inspector: null, ledger: box(0, 30, 120) }),
      sample('breather', 200, '10 · +1.0/s', { ledger: box(0, 31) }),
    ]);
    expect(checked.shifts.map((s) => [s.region, s.step, s.ms, s.frames, s.now])).toEqual([
      ['Inspector', 'focus', 100, 2, null],
      ['ledger', 'focus', 116, 1, box(0, 30, 120)],
      ['ledger', 'breather', 200, 1, box(0, 31)],
    ]);
    const { ok, text } = layoutReport(checked, { speed: 30, seed: 5 });
    expect(ok).toBe(false);
    expect(text).toContain('FAILED, 3 shifts');
    expect(text).toContain('Inspector, in focus (0.10 s, 2 frames): was 100.0×20.0 at (0.0, 210.0), now missing');
  });

  it('lets a region of tending alone leave in focus (#370), and still holds it to its box whenever it is there', () => {
    const away = checkLayout([sample('tending', 0, '9 · +1.0/s'), sample('focus', 100, '10 · +1.0/s', { 'front slot': null }), sample('tending after focus', 200, '10 · +1.0/s')]);
    expect(away.shifts).toEqual([]);
    const back = checkLayout([sample('tending', 0, '9 · +1.0/s'), sample('focus', 100, '10 · +1.0/s', { 'front slot': null }), sample('tending after focus', 200, '10 · +1.0/s', { 'front slot': box(4, 120) })]);
    expect(back.shifts.map((s) => [s.region, s.step])).toEqual([['front slot', 'tending after focus']]);
    // The panel's box is the session view's in focus: it may not leave.
    expect(checkLayout([sample('tending', 0, '9 · +1.0/s'), sample('focus', 100, '10 · +1.0/s', { panel: null })]).shifts.map((s) => s.region)).toEqual(['panel']);
  });

  it('fails a run that proves nothing: no frames, a region missing from the first, or the honey never gaining a digit', () => {
    expect(checkLayout([]).empty).toBe('no frames were sampled');
    expect(checkLayout([sample('tending', 0, '9 · +1.0/s', { map: null })]).empty).toBe('the first frame (tending) has no map');
    const flat = checkLayout([sample('tending', 0, '12 · +1.0/s'), sample('focus', 100, '98 · +1.0/s')]);
    expect(flat.empty).toMatch(/never crossed a digit boundary/);
    expect(layoutReport(flat, { speed: 30, seed: 5 }).ok).toBe(false);
  });
});
