import { describe, expect, it } from 'vitest';
import { createHost } from './host';
import { initialState } from '../engine/engine';
import { D, fmt } from '../engine/num';

describe('host', () => {
  it('advances flow by the wall-clock gap between frames, not the frame count', () => {
    const host = createHost(initialState(), 0);
    host.dispatch({ type: 'beginFlow', at: 0 });
    host.frame(16);
    host.frame(10_016); // a long stall: ten seconds in one frame
    expect(fmt(host.state.value.honey)).toBe('10');
  });

  it('keeps honey frozen while tending', () => {
    const host = createHost(initialState(), 0);
    host.dispatch({ type: 'beginFlow', at: 0 });
    host.frame(4_000);
    host.dispatch({ type: 'endFlow', at: 5_000 });
    host.frame(60_000);
    expect(fmt(host.state.value.honey)).toBe('5');
  });

  it('holds back the time between hide and show as provisional, with no frames in between', () => {
    const host = createHost(initialState(), 0);
    host.dispatch({ type: 'beginFlow', at: 0 });
    host.frame(5_000);
    host.dispatch({ type: 'hide', at: 5_000 });
    host.dispatch({ type: 'show', at: 65_000 }); // hidden tabs get no frames
    host.frame(70_000);
    host.dispatch({ type: 'endFlow', at: 70_000 });
    expect(host.state.value.credited).toBe(10);
    expect(host.state.value.honesty?.awaySeconds).toBe(60);
  });

  it('credits flow only from the moment Begin flow was dispatched', () => {
    const host = createHost(initialState(), 0);
    host.frame(30_000);
    host.dispatch({ type: 'beginFlow', at: 30_000 });
    host.frame(32_000);
    expect(fmt(host.state.value.honey)).toBe('2');
  });

  it('replaces the whole state, as an import does, and keeps the clock', () => {
    const host = createHost(initialState(), 0);
    host.frame(5_000);
    host.replace({ ...initialState(), honey: D(7), session: { mode: 'flow', since: 5_000 } });
    host.frame(8_000);
    expect(fmt(host.state.value.honey)).toBe('10');
  });
});
