/** The royal jelly gates (spec 14): what each total of jelly paid in all opens, and the next one ahead. */
import { describe, expect, it } from 'vitest';
import { JELLY_GATES, nextJellyGate, swarmHardening, TUNING } from './engine';
import { D, toNumber } from './num';

describe('the jelly gates', () => {
  it('are ♄’s sanctum, the Supernals and the Stone’s waiting stages, in the order of their thresholds', () => {
    expect(JELLY_GATES.map((g) => g.threshold)).toEqual([TUNING.saturnJelly, TUNING.abyssJelly, 1950, 2600, 2900]);
    expect(JELLY_GATES.map((g) => g.opens)).toEqual(['the ♄ sanctum mapped', 'the Supernals mapped', 'the Stone’s White stage', 'the Stone’s Yellow stage', 'the Stone’s Red stage']);
  });

  it('names the first gate not yet paid, none once all are', () => {
    expect(nextJellyGate(D(0))?.threshold).toBe(TUNING.saturnJelly);
    expect(nextJellyGate(D(TUNING.saturnJelly))?.threshold).toBe(TUNING.abyssJelly);
    expect(nextJellyGate(D(5000))).toBeNull();
  });
});

describe('swarmHardening', () => {
  it('is ×swarmFactor per swarm', () => {
    expect(toNumber(swarmHardening(0))).toBe(1);
    expect(toNumber(swarmHardening(2))).toBeCloseTo(1.1025);
  });
});
