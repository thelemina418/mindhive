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

  it('flags a stretch of more than 3h from the first Citrinitas hive’s founding, and none of 3h, in the ♄ hive or 3.5h in Albedo before it', () => {
    // Albedo: 50h → 53.5h. The ♄ hive: ♄ unsealed 55h → its swarm at 59h, 4h, left to the swarm interval (#44).
    // The first Citrinitas hive: swarm 1 59h → First Spirit 62.5h, then 65.5h (3h) and 66h.
    const report = {
      reached: [at('a', 'A', 50), at('b', 'B', 53.5), at('unseal-saturn', '♄ unsealed', 55), at('first-spirit', 'First Spirit', 62.5), at('c', 'C', 65.5), at('abyss-reached', 'Abyss reached', 66)],
      tendings: [tending(50), tending(55), tending(59, 1), tending(66, 1)],
    };
    expect(paceFlags(report, checks).filter((f) => f.includes('Citrinitas'))).toEqual([
      '3.5h with no new milestone in Citrinitas (swarm 1 59.0h → First Spirit 62.5h)',
    ]);
  });

  it('judges nothing before a hive is founded in Citrinitas', () => {
    const report = { reached: [at('unseal-saturn', '♄ unsealed', 55)], tendings: [tending(55), tending(65)] };
    expect(paceFlags(report, checks).filter((f) => f.includes('Citrinitas'))).toEqual([]);
  });

  it('counts a recurring milestone in each hive it is recorded in', () => {
    // ♄ unsealed at 55h; swarms at 56h and 64h found hives 2 and 3. Ring 1 falls in each, 2.5h in:
    // hive 2 runs 56 → 58.5 → 64h (5.5h flagged), hive 3 64 → 66.5 → 68h.
    const ring1 = (hours: number, hive: number) => ({ ...at('ring-1-falls', 'Ring 1 falls', hours), hive });
    const report = {
      reached: [at('unseal-saturn', '♄ unsealed', 55), ring1(58.5, 2), ring1(66.5, 3)],
      tendings: [tending(55), tending(56, 1), tending(64, 2), tending(68, 2)],
    };
    expect(paceFlags(report, checks).filter((f) => f.includes('Citrinitas'))).toEqual([
      '5.5h with no new milestone in Citrinitas (Ring 1 falls 58.5h → swarm 2 64.0h)',
    ]);
  });

  it('judges each Citrinitas hive from its founding swarm, and stops at the Abyss crossed', () => {
    // A swarm at 56h founds a hive; it reaches nothing until 59.5h. The crossing at 59.5h: 59.5h → 65h is spec 08's.
    const report = {
      reached: [at('unseal-saturn', '♄ unsealed', 55), at('abyss-crossed', 'Abyss crossed', 59.5)],
      tendings: [tending(55), tending(56, 1), tending(65, 1)],
    };
    expect(paceFlags(report, checks).filter((f) => f.includes('Citrinitas'))).toEqual([
      '3.5h with no new milestone in Citrinitas (swarm 1 56.0h → Abyss crossed 59.5h)',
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
  it('leaves stretches from the hour Citrinitas begins to its own check', () => {
    const reached = [{ label: 'A', hours: 1 }, { label: 'B', hours: 10 }];
    expect(findGaps(reached, 20, [], 10)).toEqual([{ from: { label: 'A', hours: 1 }, to: { label: 'B', hours: 10 } }]);
  });
});
