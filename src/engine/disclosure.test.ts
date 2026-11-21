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
});
