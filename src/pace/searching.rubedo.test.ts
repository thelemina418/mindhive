import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYERS } from './registry';
import { runPace, type PaceReport } from './run';
import type { GameState } from '../engine/engine';
import { budget } from '../test-budget';

/** The hive a milestone fell in, null when not reached. */
const hiveOf = (report: PaceReport, id: string) => report.reached.find((m) => m.id === id)?.hive ?? null;

/** Whether the first Stone has been made. */
const made = (s: GameState) => (s.stonesMade ?? 0) >= 1;

// A searching run past the crossing takes the better part of an hour, so the
// guard runs only when asked, as #30's does:
// `PACE_SEARCHING=1 npx vitest run src/pace/searching.rubedo.test.ts`.
// It also runs nightly in CI (.github/workflows/searching-guards.yml, #40).
describe.skipIf(!process.env.PACE_SEARCHING)('the searching player’s guard over Rubedo (#62, #63)', () => {
  // Seed 42. Each run stops as soon as its answer is settled (#63), which
  // changes no verdict: the plain player once it has made the Stone; the
  // searching player once it has made it, or once it has founded the hive
  // before the plain player's without making it, since any Stone it makes
  // later falls in that hive or a later one.
  it('makes the first Stone no more than one hive before the plain player on seed 42', () => {
    const plain = runPace({ hours: 270, milestones: MILESTONES, player: PLAYERS.plain, seed: 42, until: made });
    const plainHive = hiveOf(plain, 'the-stone-is-made')!;
    expect(plainHive).not.toBeNull();
    const hours = plain.reached.find((m) => m.id === 'the-stone-is-made')!.hours;
    const searching = runPace({ hours, milestones: MILESTONES, player: PLAYERS.searching, seed: 42, until: (s) => made(s) || s.swarms + 1 >= plainHive - 1 });
    const searchingHive = hiveOf(searching, 'the-stone-is-made') ?? searching.state.swarms + 1;
    console.log(`plain: Stone ${hours.toFixed(1)}h, hive ${plainHive}; searching: hive ${searchingHive} at ${searching.endHours.toFixed(1)}h`);
    expect(searchingHive).toBeGreaterThanOrEqual(plainHive - 1);
  }, budget(7_200_000));
});
