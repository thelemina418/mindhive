import { describe, expect, it } from 'vitest';
import { paceFlags } from './checks';
import { findGaps } from './gaps';
import { PLAYER_CHECKS } from './registry';
import type { TendingRecord } from './tendings';

/** A tending at `hours` with nothing else of note, `swarms` swarms in. */
const tending = (hours: number, swarms = 0): TendingRecord => ({
  hours,
  openCells: 4,
  glyphAllowance: 4,
  levelsBought: 0,
  unsealedCount: 0,
  swarms,
  honeyRate: 0,
});

const at = (id: string, label: string, hours: number) => ({ id, label, target: '—', hours });

describe.each(['plain', 'searching'] as const)('the %s player’s flat stretches in Citrinitas', (player) => {
  const checks = PLAYER_CHECKS[player];

  it('flags a stretch of more than 2h from ♄ unsealed, and none of 2.5h in Albedo before it', () => {
    // Albedo: 50h → 52.5h. Citrinitas: ♄ unsealed 55h → First Spirit 57.5h, then 58h and 60h.
    const report = {
      reached: [at('a', 'A', 50), at('b', 'B', 52.5), at('unseal-saturn', '♄ unsealed', 55), at('first-spirit', 'First Spirit', 57.5), at('abyss-reached', 'Abyss reached', 58)],
      tendings: [tending(50), tending(55), tending(60)],
    };
    expect(paceFlags(report, checks).filter((f) => f.includes('Citrinitas'))).toEqual([
      '2.5h with no new milestone in Citrinitas (♄ unsealed 55.0h → First Spirit 57.5h)',
    ]);
  });

  it('judges each Citrinitas hive from its founding swarm, and stops at the Abyss crossed', () => {
    // A swarm at 56h founds a hive; it reaches nothing until 59h. The crossing at 59h: 59h → 65h is spec 08's.
    const report = {
      reached: [at('unseal-saturn', '♄ unsealed', 55), at('abyss-crossed', 'Abyss crossed', 59)],
      tendings: [tending(55), tending(56, 1), tending(65, 1)],
    };
    expect(paceFlags(report, checks).filter((f) => f.includes('Citrinitas'))).toEqual([
      '3.0h with no new milestone in Citrinitas (swarm 1 56.0h → Abyss crossed 59.0h)',
    ]);
  });

  it('holds only Albedo hives to the 4–8h swarm interval', () => {
    // Swarms at 40h and 42h (Albedo, 2h apart), ♄ unsealed at 45h, then swarms at 46h
    // (ending the hive founded at 42h, in Albedo) and 60h (ending one founded in Citrinitas, 14h on).
    const report = {
      reached: [at('unseal-saturn', '♄ unsealed', 45)],
      tendings: [tending(40, 1), tending(42, 2), tending(45, 2), tending(46, 3), tending(60, 4)],
    };
    const intervals = paceFlags(report, checks).filter((f) => f.includes('outside 4–8h'));
    expect(intervals).toEqual(['swarm 2 at 42.0h, 2.0h after swarm 1, outside 4–8h']);
  });
});

describe('findGaps once Citrinitas begins', () => {
  it('leaves stretches from the hour Citrinitas begins to its own 2h check', () => {
    const reached = [{ label: 'A', hours: 1 }, { label: 'B', hours: 10 }];
    expect(findGaps(reached, 20, [], 10)).toEqual([{ from: { label: 'A', hours: 1 }, to: { label: 'B', hours: 10 } }]);
  });
});
