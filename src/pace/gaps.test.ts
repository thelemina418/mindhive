import { describe, expect, it } from 'vitest';
import { findGaps } from './gaps';

describe('findGaps', () => {
  it('flags a stretch of more than 2 credited hours between consecutive milestones', () => {
    const gaps = findGaps([{ label: 'A', hours: 1 }, { label: 'B', hours: 1.5 }, { label: 'C', hours: 4 }], 4);
    expect(gaps).toEqual([{ from: { label: 'B', hours: 1.5 }, to: { label: 'C', hours: 4 } }]);
  });

  it('does not flag a stretch of exactly 2 hours', () => {
    expect(findGaps([{ label: 'A', hours: 0.5 }, { label: 'B', hours: 2.5 }], 2.5)).toEqual([]);
  });

  it('flags a long stretch from the start before the first milestone', () => {
    expect(findGaps([{ label: 'A', hours: 3 }], 3)).toEqual([{ from: { label: 'start', hours: 0 }, to: { label: 'A', hours: 3 } }]);
  });

  it('flags a long stretch after the last milestone up to the end of the run', () => {
    expect(findGaps([{ label: 'A', hours: 1 }], 10)).toEqual([{ from: { label: 'A', hours: 1 }, to: { label: 'end of run', hours: 10 } }]);
  });
});
