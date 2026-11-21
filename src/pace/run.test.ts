import { describe, expect, it } from 'vitest';
import { runPace, type Milestone, type Strategy } from './run';
import { gte, D } from '../engine/num';
import { STRATEGIES } from './registry';

describe('runPace', () => {
  it('runs tending strategies once per cycle, after a 50-minute flow session and a breather', () => {
    const seen: { credited: number; mode: string }[] = [];
    const spy: Strategy = { id: 'spy', tend: (s) => (seen.push({ credited: s.credited, mode: s.session.mode }), s) };
    runPace({ hours: 3, milestones: [], strategies: [spy] });
    expect(seen).toEqual([
      { credited: 3600, mode: 'tending' },
      { credited: 7200, mode: 'tending' },
      { credited: 10800, mode: 'tending' },
    ]);
  });

  it('records a registered milestone once, at the credited hours it was first reached', () => {
    const honey: Milestone = { id: 'h', label: '6000 honey', target: '—', reached: (s) => gte(s.honey, D(6000)) };
    const report = runPace({ hours: 4, milestones: [honey], strategies: STRATEGIES });
    // The first cycle makes nothing (an empty hive). The second makes 4200 in
    // flow and 2400 in its breather, so 6000 is first seen at the end of it.
    expect(report.reached).toEqual([{ id: 'h', label: '6000 honey', target: '—', hours: 2 }]);
  });

  it('grows honey and Tide at the opening layout’s computed rates once the allowance is placed', () => {
    const report = runPace({ hours: 3, milestones: [], strategies: STRATEGIES });
    // Sol on B, Luna on A (02-hive.md): 1.4 honey/s and 0.6 Tide/s in flow
    // (50 min: 4200 honey, 1800 Tide); 2 honey/s at ×2 in a breather (10 min:
    // 2400 honey, no Tide). The first cycle runs on the empty hive.
    expect(report.state.honey.toNumber()).toBeCloseTo(2 * (4200 + 2400));
    expect(report.state.tide.toNumber()).toBeCloseTo(2 * 1800);
  });

  it('lists registered milestones the run never reached, with their targets', () => {
    const never: Milestone = { id: 'n', label: 'First swarm', target: '8–10h', reached: () => false };
    const report = runPace({ hours: 2, milestones: [never], strategies: [] });
    expect(report.unreached).toEqual([{ id: 'n', label: 'First swarm', target: '8–10h' }]);
    expect(report.reached).toEqual([]);
  });

  it('flags the stretch with no new milestone up to the end of the span', () => {
    const report = runPace({ hours: 5, milestones: [], strategies: [] });
    expect(report.endHours).toBe(5);
    expect(report.gaps).toEqual([{ from: { label: 'start', hours: 0 }, to: { label: 'end of run', hours: 5 } }]);
  });
});
