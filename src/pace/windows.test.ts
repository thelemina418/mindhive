import { describe, expect, it } from 'vitest';
import { MILESTONES } from './registry';

/**
 * The tolerance recorded for each approximate target (`~…h`): ♄ unsealed at
 * 60h ± 3h and the Stone at about 250h read as 235–265h (ADR 0005 and
 * docs/build-log.md, #63 and #89; the registry pins check both bands).
 */
const APPROXIMATE: Record<string, { min: number; max: number }> = {
  '~60h': { min: 57, max: 63 },
  '~250h': { min: 235, max: 265 },
};

/** The window a target's own text sets in credited hours: a range `a–bh`, a bound `≤nh`, or none. */
function windowOfText(target: string): { min?: number; max?: number } | undefined {
  const range = /^(\d+(?:\.\d+)?)–(\d+(?:\.\d+)?)h$/.exec(target);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const bound = /^([≤≥])(\d+(?:\.\d+)?)h$/.exec(target);
  if (bound) return bound[1] === '≤' ? { max: Number(bound[2]) } : { min: Number(bound[2]) };
  return APPROXIMATE[target];
}

describe('each milestone’s window (#144)', () => {
  it.each(MILESTONES.map((m) => [m.id, m] as const))('%s: its window agrees with its target text', (_, m) => {
    expect(m.window).toEqual(windowOfText(m.target));
  });

  it('gives every range and bound in credited hours a window, and the two approximate targets theirs', () => {
    expect(Object.fromEntries(MILESTONES.filter((m) => m.window).map((m) => [m.id, m.window]))).toEqual({
      'first-conquest': { max: 1 },
      'unseal-mercury': { min: 3, max: 5 },
      'unseal-venus': { min: 6, max: 9 },
      'first-swarm': { min: 8, max: 10 },
      'unseal-mars': { min: 15, max: 60 },
      'unseal-jupiter': { min: 15, max: 60 },
      'reach-saturn-sanctum': { min: 50, max: 60 },
      'unseal-saturn': { min: 57, max: 63 },
      'abyss-crossed': { min: 125, max: 145 },
      'the-stone-is-made': { min: 235, max: 265 },
    });
  });
});
