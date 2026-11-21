import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startAutosave } from './autosave';

describe('autosave', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('saves every 10 s', () => {
    const save = vi.fn();
    startAutosave(save, new EventTarget());
    vi.advanceTimersByTime(9_999);
    expect(save).toHaveBeenCalledTimes(0);
    vi.advanceTimersByTime(1);
    expect(save).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(20_000);
    expect(save).toHaveBeenCalledTimes(3);
  });

  it('saves on every visibility change', () => {
    const save = vi.fn();
    const doc = new EventTarget();
    startAutosave(save, doc);
    doc.dispatchEvent(new Event('visibilitychange'));
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('stops saving once stopped', () => {
    const save = vi.fn();
    const doc = new EventTarget();
    const stop = startAutosave(save, doc);
    stop();
    vi.advanceTimersByTime(60_000);
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(save).not.toHaveBeenCalled();
  });
});
