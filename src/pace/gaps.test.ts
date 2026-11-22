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

  it('judges each hive from its founding to its swarm, the last to the end of the run', () => {
    // Hive 1: 0h → swarm at 10h, where First swarm is reached; M2 at 6.5h
    // leaves 3.5h. Hive 2: 10h → swarm at 16h, nothing reached in it, 6h.
    // Hive 3: 16h → end at 18h, 2h.
    const reached = [2, 4.5, 6.5, 10].map((hours, i) => ({ label: `M${i}`, hours }));
    expect(findGaps(reached, 18, [10, 16])).toEqual([
      { from: { label: 'M2', hours: 6.5 }, to: { label: 'M3', hours: 10 } },
      { from: { label: 'swarm 1', hours: 10 }, to: { label: 'swarm 2', hours: 16 } },
    ]);
  });

  it('counts a milestone reached within a later hive toward that hive', () => {
    const reached = [2.5, 5, 7.5, 10, 13].map((hours, i) => ({ label: `M${i}`, hours }));
    expect(findGaps(reached, 15, [10])).toEqual([]);
  });

  it('judges a run with no swarm as one hive to its end, past 10h', () => {
    const steady = [2.5, 5, 7.5].map((hours, i) => ({ label: `M${i}`, hours }));
    expect(findGaps(steady, 15)).toEqual([{ from: { label: 'M2', hours: 7.5 }, to: { label: 'end of run', hours: 15 } }]);
  });
});
