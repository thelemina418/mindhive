import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYERS } from './registry';
import { runPace } from './run';
import { budget } from '../test-budget';

describe('the Albedo arc over 60h (#75)', () => {
  // docs/build-log.md (#75): the derived Albedo table, with the Queen row's
  // conquest multiplier and the ♄ sanctum mapped at saturnJelly royal jelly.
  // The plain player meets ♂ and ♃ at 15–60h and the ♄ sanctum at 50–60h on
  // every seed; the searching player's hours are recorded, not targets.
  // Re-derived by #89 (auto-targeting in every arc, docs/build-log.md 11):
  // ring 3 45 000, ♂ ×30, ♃ ×80, ♄ ×40 and saturnJelly 615 put ♄ unsealed
  // inside 60h ± 3h. The ♄ sanctum is now reached at 57.5–60.0h, and at
  // 61.7h on seed 7, past these 60h and the 50–60h target.
  const ARC = ['first-swarm', 'unseal-mars', 'unseal-jupiter', 'reach-saturn-sanctum'] as const;
  /** Credited minutes of each Albedo milestone, null when not reached in 60h. */
  const recorded = {
    // Re-recorded by #110 (spec 13): Queen levels bought in the bivouac, before the founding. The ♄ sanctum is
    // now reached inside 60h on seed 4 only (plain) and seed 42 (searching).
    // Re-recorded by #111 (spec 13: ☿'s Conduit kept, auto-swarm's Queen buys): the plain player's seed 4 now reaches
    // the ♄ sanctum at 64.2h, so on no seed inside 60h; reported, not retuned (docs/build-log.md, #111).
    // Re-recorded by #118 (spec 14, Dignity at k 0.1): seed 5's ♂ and ♃ each a cycle sooner.
    // Re-recorded by #125 (spec 15, paths by contact): the plain player reaches the ♄ sanctum inside 60h on seeds 4,
    // 7 and 42, and seed 7's ♂ moves to 29.2h, hive 5 (docs/build-log.md, #125).
    // Re-recorded by #133 (Nigredo's and Albedo's tables re-derived for paths by contact): the plain player unseals ♂
    // in hive 3 on every seed and reaches the ♄ sanctum at 53.3–59.2h on every seed (docs/build-log.md, #133).
    // Re-recorded by #135 (☉'s practice, ♂ ×20 and Nigredo re-derived): seed 4's ♂ moves to hive 3 at 17.5h; the
    // searching player works the ☉ habit too here (the default rotation), and still unseals ♂ no more than a hive
    // before the plain player (docs/build-log.md, #135).
    // Re-recorded by #136 (the hive always has a target; Albedo's ring 2 48 000, ring 3 32 000, ♂ ×25, ♃ ×60 and
    // saturnJelly 480): the plain player unseals ♂ in hive 2 or 3 at 16.7–23.3h, ♃ at 19.2–48.3h and reaches the ♄
    // sanctum at 55.0–60.0h on every seed (docs/build-log.md, #136).
    plain: { 1: [600, 1000, 1600, 3600], 4: [600, 1150, 1850, 3500], 5: [600, 1050, 2900, 3400], 7: [550, 1300, 1150, 3300], 42: [600, 1400, 2050, 3550] },
    searching: { 1: [650, 850, 1750, 3150], 4: [550, 700, 1400, 3150], 5: [600, 1000, 1300, 3050], 7: [550, 950, 1250, 3150], 42: [650, 1150, 1650, 3100] },
  } as const;
  const runs = new Map<string, ReturnType<typeof runPace>>();
  const run = (player: 'plain' | 'searching', seed: number) => {
    const key = `${player} ${seed}`;
    if (!runs.has(key)) runs.set(key, runPace({ hours: 60, milestones: MILESTONES, player: PLAYERS[player], seed }));
    return runs.get(key)!;
  };
  /** The credited minute a milestone was reached at, rounded: credited seconds gather rounding error over 60h. */
  const at = (report: ReturnType<typeof runPace>, id: string) => {
    const hours = report.reached.find((m) => m.id === id)?.hours;
    return hours === undefined ? null : Math.round(hours * 60);
  };

  for (const player of ['plain', 'searching'] as const) {
    it.each([1, 4, 5, 7, 42] as const)(`pins the ${player} player’s First swarm, ♂, ♃ and ♄ sanctum hours on seed %i`, (seed) => {
      expect(ARC.map((id) => at(run(player, seed), id))).toEqual(recorded[player][seed]);
      // 20 minutes: since #136 a searching 60h run takes 7–13 minutes under vitest (the hive chooses a target after
      // every trial placement).
    }, budget(1_200_000));
  }

  // Seed 7 skipped from #125 (paths by contact) and restored by #133's re-derivation: the plain player unseals ♂ in
  // hive 3 again (docs/build-log.md, #133).
  it.each([1, 4, 5, 7, 42] as const)('the searching player unseals ♂ no more than one hive before the plain player on seed %i', (seed) => {
    /** The hive ♂ was unsealed in, Infinity when never. */
    const hive = (report: ReturnType<typeof runPace>) => report.reached.find((m) => m.id === 'unseal-mars')?.hive ?? Infinity;
    expect(hive(run('searching', seed))).toBeGreaterThanOrEqual(hive(run('plain', seed)) - 1);
  }, budget(1_200_000));
});
