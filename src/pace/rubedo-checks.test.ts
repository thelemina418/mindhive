import { describe, expect, it } from 'vitest';
import { paceFlags } from './checks';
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

const at = (id: string, label: string, hours: number, hive?: number) => ({ id, label, target: '—', hours, ...(hive === undefined ? {} : { hive }) });

const rubedoFlags = (report: Parameters<typeof paceFlags>[0], player: 'plain' | 'searching') =>
  paceFlags(report, PLAYER_CHECKS[player]).filter((f) => f.includes('Rubedo'));

describe.each(['plain', 'searching'] as const)('the %s player’s flat stretches in Rubedo', (player) => {
  it('flags a stretch of more than 2h in a Rubedo hive, from the crossing to the Stone, and none of 2h', () => {
    // Crossed at 130h; the swarm at 131h founds the first Rubedo hive, which reaches ring 5 at 133.5h (2.5h, flagged),
    // Black at 135.5h (2h), then the Stone at 137h.
    const report = {
      reached: [
        at('abyss-crossed', 'Abyss crossed', 130, 1),
        at('first-rubedo-hive', 'First Rubedo hive', 131, 2),
        at('ring-5-reached', 'Ring 5 reached', 133.5, 2),
        at('stone-black', 'Stone · Black', 135.5, 2),
        at('the-stone-is-made', 'The Stone is made', 137, 2),
      ],
      tendings: [tending(129), tending(131, 1), tending(137, 1)],
    };
    expect(rubedoFlags(report, player)).toEqual(['2.5h with no new milestone in Rubedo (swarm 1 131.0h → Ring 5 reached 133.5h)']);
  });

  it('judges the hive the Abyss fell in from the crossing, and each hive to its swarm', () => {
    // Crossed at 130h; nothing until the swarm at 132.5h (2.5h); the next hive runs to 133h.
    const report = {
      reached: [at('abyss-crossed', 'Abyss crossed', 130, 1), at('first-rubedo-hive', 'First Rubedo hive', 132.5, 2), at('the-stone-is-made', 'The Stone is made', 133, 2)],
      tendings: [tending(129), tending(132.5, 1), tending(134, 1)],
    };
    expect(rubedoFlags(report, player)).toEqual(['2.5h with no new milestone in Rubedo (Abyss crossed 130.0h → First Rubedo hive 132.5h)']);
  });

  it('ignores Multiplicatio: no stretch after the Stone is made is judged, however long', () => {
    const report = {
      reached: [at('abyss-crossed', 'Abyss crossed', 130, 1), at('the-stone-is-made', 'The Stone is made', 131, 1), { ...at('stone-2', 'Stone 2', 160, 1), recurs: true as const }],
      tendings: [tending(129), tending(170)],
    };
    expect(rubedoFlags(report, player)).toEqual([]);
  });

  it('judges nothing before the Abyss is crossed', () => {
    const report = { reached: [at('unseal-saturn', '♄ unsealed', 60)], tendings: [tending(60), tending(70)] };
    expect(rubedoFlags(report, player)).toEqual([]);
  });

  it('judges to the end of the run while the Stone is not made', () => {
    const report = { reached: [at('abyss-crossed', 'Abyss crossed', 130, 1)], tendings: [tending(129), tending(133)] };
    expect(rubedoFlags(report, player)).toEqual(['3.0h with no new milestone in Rubedo (Abyss crossed 130.0h → end of run 133.0h)']);
  });
});
