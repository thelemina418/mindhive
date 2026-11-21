import { describe, expect, it } from 'vitest';
import { STRATEGIES } from './registry';
import { initialState } from '../engine/engine';

const placeAll = STRATEGIES.find((s) => s.id === 'place-all-allowance')!;

describe('the baseline place-all-allowance move', () => {
  it('places every glyph of the allowance, sources first, on the open cells nearest the Heart', () => {
    expect(placeAll.tend(initialState(), 0).hive.contents).toEqual({
      '1,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '2,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
    });
  });

  it('changes nothing once the allowance is all placed', () => {
    const placed = placeAll.tend(initialState(), 0);
    expect(placeAll.tend(placed, 0)).toBe(placed);
  });
});
