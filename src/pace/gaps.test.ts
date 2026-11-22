import { describe, expect, it } from 'vitest';
import { findGaps } from './gaps';

describe('findGaps', () => {
  it('flags a stretch of more than 3 credited hours between consecutive milestones', () => {
    const gaps = findGaps([{ label: 'A', hours: 1 }, { label: 'B', hours: 1.5 }, { label: 'C', hours: 5 }], 5);
    expect(gaps).toEqual([{ from: { label: 'B', hours: 1.5 }, to: { label: 'C', hours: 5 } }]);
  });

  it('does not flag a stretch of exactly 3 hours', () => {
    expect(findGaps([{ label: 'A', hours: 0.5 }, { label: 'B', hours: 3.5 }], 3.5)).toEqual([]);
  });

  it('flags a long stretch from the start before the first milestone', () => {
    expect(findGaps([{ label: 'A', hours: 4 }], 4)).toEqual([{ from: { label: 'start', hours: 0 }, to: { label: 'A', hours: 4 } }]);
  });

  it('flags a long stretch after the last milestone up to the end of the run', () => {
    expect(findGaps([{ label: 'A', hours: 1 }], 5)).toEqual([{ from: { label: 'A', hours: 1 }, to: { label: 'end of run', hours: 5 } }]);
  });

  it('judges only 0–10h: a stretch is cut at 10h, and milestones after it are not counted', () => {
    // A 6.5h → 14h stretch is 3.5h long within 0–10h; 7.5h → 14h is 2.5h.
    const late = [2, 4.5, 6.5, 14].map((hours, i) => ({ label: `M${i}`, hours }));
    expect(findGaps(late, 15)).toEqual([{ from: { label: 'M2', hours: 6.5 }, to: { label: '10h', hours: 10 } }]);
    const steady = [2.5, 5, 7.5, 14].map((hours, i) => ({ label: `M${i}`, hours }));
    expect(findGaps(steady, 15)).toEqual([]);
  });
});
