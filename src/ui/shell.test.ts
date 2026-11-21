import { describe, expect, it } from 'vitest';
import { createShell } from './shell';
import { initialState } from '../engine/engine';
import { D, fmt } from '../num/num';

describe('shell', () => {
  it('advances flow by the wall-clock gap between frames, not the frame count', () => {
    const shell = createShell(initialState(), 0);
    shell.dispatch({ type: 'beginFlow', at: 0 });
    shell.frame(16);
    shell.frame(10_016); // a long stall: ten seconds in one frame
    expect(fmt(shell.state.value.honey)).toBe('10');
  });

  it('keeps honey frozen while tending', () => {
    const shell = createShell(initialState(), 0);
    shell.dispatch({ type: 'beginFlow', at: 0 });
    shell.frame(4_000);
    shell.dispatch({ type: 'endFlow', at: 5_000 });
    shell.frame(60_000);
    expect(fmt(shell.state.value.honey)).toBe('5');
  });

  it('holds back the time between hide and show as provisional, with no frames in between', () => {
    const shell = createShell(initialState(), 0);
    shell.dispatch({ type: 'beginFlow', at: 0 });
    shell.frame(5_000);
    shell.dispatch({ type: 'hide', at: 5_000 });
    shell.dispatch({ type: 'show', at: 65_000 }); // hidden tabs get no frames
    shell.frame(70_000);
    shell.dispatch({ type: 'endFlow', at: 70_000 });
    expect(shell.state.value.credited).toBe(10);
    expect(shell.state.value.honesty?.awaySeconds).toBe(60);
  });

  it('credits flow only from the moment Begin flow was dispatched', () => {
    const shell = createShell(initialState(), 0);
    shell.frame(30_000);
    shell.dispatch({ type: 'beginFlow', at: 30_000 });
    shell.frame(32_000);
    expect(fmt(shell.state.value.honey)).toBe('2');
  });

  it('replaces the whole state, as an import does, and keeps the clock', () => {
    const shell = createShell(initialState(), 0);
    shell.frame(5_000);
    shell.replace({ ...initialState(), honey: D(7), session: { mode: 'flow', since: 5_000 } });
    shell.frame(8_000);
    expect(fmt(shell.state.value.honey)).toBe('10');
  });
});
