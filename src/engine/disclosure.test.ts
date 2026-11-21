import { describe, expect, it } from 'vitest';
import { advance, apply, disclosure, initialState } from './engine';
import { startFlow } from './flow.test-helper';

const SEVEN = ['hive', 'Sol', 'Luna', 'qliphah', 'honey', 'goal', 'beginFlow'];

describe('disclosure', () => {
  it('reports exactly the seven first-screen elements for a fresh game', () => {
    expect(disclosure(initialState())).toEqual(SEVEN);
  });

  it('keeps the seven while the first session runs', () => {
    const flowing = advance(startFlow(initialState(), 0), 60, 'flow');
    expect(disclosure(flowing)).toEqual(SEVEN);
  });

  it('adds the Almanac and Grimoire once the first session has ended', () => {
    const flowing = advance(startFlow(initialState(), 0), 60, 'flow');
    const ended = apply(flowing, { type: 'endFlow', at: 60_000 });
    expect(disclosure(ended)).toEqual([...SEVEN, 'almanac', 'grimoire']);
  });

  it('adds the target while a target is set, and drops it once cleared', () => {
    const targeted = apply(initialState(), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    expect(disclosure(targeted)).toEqual([...SEVEN, 'target']);
    expect(disclosure(apply(targeted, { type: 'clearTarget', at: 0 }))).toEqual(SEVEN);
  });
});
