import { describe, expect, it } from 'vitest';
import { lastCell } from '../engine/ground.test-helper';
import { nextBetter, jellyRate, type Rung } from './farming';
import { runPace } from './run';

const rung = (retake: Rung['retake'], taken: Rung['taken']): Rung => ({ retaken: 'gamaliel', retake, next: 'samael', taken });

describe('the farming check (spec 06, Pace runner)', () => {
  it('reads each side as royal jelly per credited hour, and 0 for one that didn’t fall', () => {
    expect(jellyRate({ jelly: 6, hours: 2 })).toBe(3);
    expect(jellyRate(null)).toBe(0);
  });

  it('compares retaking the shell just beaten (repeat bounty plus any reliquary’s first jelly ÷ its time) with taking the next (first bounty ÷ its time)', () => {
    // Retaking Gamaliel: 5 jelly over 2 hours, 2.5 an hour. Taking Samael: 32 over 10 hours, 3.2 an hour.
    expect(nextBetter(rung({ jelly: 5, hours: 2 }, { jelly: 32, hours: 10 }))).toBe(true);
    // Over 16 hours Samael pays 2 an hour, so retaking is better.
    expect(nextBetter(rung({ jelly: 5, hours: 2 }, { jelly: 32, hours: 16 }))).toBe(false);
    // Equal is not better.
    expect(nextBetter(rung({ jelly: 4, hours: 2 }, { jelly: 20, hours: 10 }))).toBe(false);
  });

  it('counts a next shell that never fell as worse, and a retake that never fell as nothing', () => {
    expect(nextBetter(rung({ jelly: 5, hours: 2 }, null))).toBe(false);
    expect(nextBetter(rung(null, { jelly: 32, hours: 40 }))).toBe(true);
  });

  it('is played at the swarm after Gamaliel’s fall: a copy retakes Gamaliel, the run takes Samael', () => {
    // Gamaliel falls in the first second and the hive swarms to Samael in the tending after; the copy's retake and Samael's attempt run out of the half hour, so neither falls.
    const crafted = lastCell('gamaliel');
    const report = runPace(0.5, { ...crafted, ladder: { ...crafted.ladder, defeats: [{ shell: 'lilith', vows: {}, credited: 0 }] } });
    expect(report.attempts.map((a) => a.shell)).toEqual(['gamaliel', 'samael']);
    expect(report.farming).toEqual([{ retaken: 'gamaliel', retake: null, next: 'samael', taken: null }]);
  });
});
