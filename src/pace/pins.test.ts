import { describe, expect, it } from 'vitest';
import { formatPin, pinRuns, PINS, type Pin } from './pins';
import type { ReachedMilestone } from './run';

const at = (id: string, minutes: number, hive?: number): ReachedMilestone => ({ id, label: id, target: '', hours: minutes / 60, ...(hive === undefined ? {} : { hive }) });

describe('the registry pins’ definitions (#144)', () => {
  it('records each pin’s milestones in credited minutes, null where not reached, with the hives its file pins', () => {
    const reached = [at('first-conquest', 50), at('unseal-mercury', 250.2), at('first-swarm', 599.8), at('unseal-mars', 1000, 3)];
    expect(PINS.reviewFixes.record(reached)).toEqual([50, 250, null]);
    expect(PINS.firstSwarm.record(reached)).toEqual(600);
    expect(PINS.albedoArc.record(reached)).toEqual([600, 1000, null, null]);
    const late = [at('unseal-saturn', 3750, 4), at('first-spirit', 7800, 11), at('abyss-reached', 8400, 12), at('abyss-crossed', 8600, 12), at('first-rubedo-hive', 8650, 13)];
    expect(PINS.citrinitasArc.record(late)).toEqual({ minutes: [3750, 7800, 8400, 8600], hive: 12 });
    expect(PINS.rubedo.record(late)).toEqual({ minutes: [8600, 8650, null, null, null, null, null, null], hives: [12, 13, null, null, null, null, null, null] });
  });

  it('runs each distinct player, seed and span once, the Citrinitas and Rubedo pins sharing their plain runs', () => {
    const runs = pinRuns(Object.values(PINS));
    // Both players on five seeds for the 15h, 20h and 60h pins; the plain player on five seeds to the first Stone.
    expect(runs).toHaveLength(35);
    expect(runs.filter((r) => r.untilStone)).toEqual([1, 4, 5, 7, 42].map((seed) => ({ player: 'plain', seed, hours: 270, untilStone: true })));
  });
});

describe('formatPin (#144)', () => {
  const values = (pin: Pin) => (player: string, seed: number) => (pin === PINS.firstSwarm ? seed * 10 + (player === 'plain' ? 0 : 1) : { minutes: [seed, null], hive: seed + 1 });

  it('prints a pin with both players in its file’s shape, a line per player keyed by seed', () => {
    expect(formatPin(PINS.firstSwarm, values(PINS.firstSwarm))).toEqual([
      '// src/pace/registry.test.ts · the First swarm milestone',
      '    plain: { 1: 10, 4: 40, 5: 50, 7: 70, 42: 420 },',
      '    searching: { 1: 11, 4: 41, 5: 51, 7: 71, 42: 421 },',
    ]);
  });

  it('prints a plain-only pin a line per seed', () => {
    expect(formatPin(PINS.citrinitasArc, values(PINS.citrinitasArc))).toEqual([
      '// src/pace/registry.citrinitas.test.ts · the Citrinitas arc',
      '    1: { minutes: [1, null], hive: 2 },',
      '    4: { minutes: [4, null], hive: 5 },',
      '    5: { minutes: [5, null], hive: 6 },',
      '    7: { minutes: [7, null], hive: 8 },',
      '    42: { minutes: [42, null], hive: 43 },',
    ]);
  });
});
