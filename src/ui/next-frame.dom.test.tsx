// @vitest-environment happy-dom
/** The per-cell preview's next pass (#204): asked for on the next frame, after render, never during it. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { signal } from '@preact/signals';
import { NextFrame } from './NextFrame';

describe('NextFrame', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** A frame clock the test runs by hand. */
  function frames() {
    const queued = new Map<number, FrameRequestCallback>();
    let next = 1;
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => (queued.set(next, f), next++));
    vi.stubGlobal('cancelAnimationFrame', (id: number) => queued.delete(id));
    return { run: () => [...queued.values()].forEach((f) => f(0)), queued };
  }

  it('bumps the tick on the next frame, once', () => {
    const clock = frames();
    const tick = signal(3);
    const root = document.createElement('div');
    act(() => render(<NextFrame tick={tick} at={3} />, root));
    expect(tick.value).toBe(3);
    expect(clock.queued.size).toBe(1);
    clock.run();
    expect(tick.value).toBe(4);
  });

  it('asks for nothing once it is gone', () => {
    const clock = frames();
    const tick = signal(0);
    const root = document.createElement('div');
    act(() => render(<NextFrame tick={tick} at={0} />, root));
    act(() => render(null, root));
    clock.run();
    expect(tick.value).toBe(0);
  });
});
