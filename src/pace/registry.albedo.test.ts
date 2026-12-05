import { describe, expect, it } from 'vitest';
import { PINS, runPin } from './pins';
import type { PaceReport } from './run';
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
  /** Credited minutes of each Albedo milestone (`ALBEDO_ARC`), null when not reached in 60h (`PINS.albedoArc`). */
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
    // Re-recorded by #186 (equal routes prefer the one past the target; Albedo's ring 2 56 000, ring 3 41 500, ♂ ×17,
    // ♃ ×79 and saturnJelly 410): the plain player unseals ♂ in hive 2 or 3 at 15.0–25.8h, ♃ at 18.3–45.8h and
    // reaches the ♄ sanctum at 54.2–59.2h on every seed (docs/build-log.md, #186).
    // Re-recorded by #186's pace fixes (Albedo's ring 2 53 500, ring 3 43 000, ♂ ×16, ♃ ×72, ♄ ×200 and saturnJelly
    // 395): the plain player unseals ♂ at 15.0–25.0h, ♃ at 17.5–50.8h and reaches the ♄ sanctum at 53.3–59.2h.
    plain: { 1: [600, 1100, 3050, 3400], 4: [600, 1050, 2200, 3250], 5: [500, 1500, 1050, 3200], 7: [550, 1100, 1950, 3550], 42: [550, 900, 2900, 3500] },
    searching: { 1: [650, 850, 1000, 2750], 4: [550, 750, 1700, 2700], 5: [500, 1000, 1300, 2650], 7: [550, 1200, 1700, 2600], 42: [500, 850, 1150, 2700] },
  } as const;
  const pin = PINS.albedoArc;
  const runs = new Map<string, PaceReport>();
  const run = (player: 'plain' | 'searching', seed: number) => {
    const key = `${player} ${seed}`;
    if (!runs.has(key)) runs.set(key, runPin({ ...pin.span, player, seed }));
    return runs.get(key)!;
  };

  for (const player of pin.players) {
    it.each(pin.seeds)(`pins the ${player} player’s First swarm, ♂, ♃ and ♄ sanctum hours on seed %i`, (seed) => {
      expect(pin.record(run(player, seed).reached)).toEqual(recorded[player][seed]);
      // 20 minutes: since #136 a searching 60h run takes 7–13 minutes under vitest (the hive chooses a target after
      // every trial placement).
    }, budget(1_200_000));
  }

  // Seed 7 skipped from #125 (paths by contact) and restored by #133's re-derivation: the plain player unseals ♂ in
  // hive 3 again (docs/build-log.md, #133).
  it.each(pin.seeds)('the searching player unseals ♂ no more than one hive before the plain player on seed %i', (seed) => {
    /** The hive ♂ was unsealed in, Infinity when never. */
    const hive = (report: PaceReport) => report.reached.find((m) => m.id === 'unseal-mars')?.hive ?? Infinity;
    expect(hive(run('searching', seed))).toBeGreaterThanOrEqual(hive(run('plain', seed)) - 1);
  }, budget(1_200_000));
});
