import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYERS } from './registry';
import { runPace, type PaceReport } from './run';

/** The hive a milestone fell in, null when not reached. */
const hiveOf = (report: PaceReport, id: string) => report.reached.find((m) => m.id === id)?.hive ?? null;

// A searching run past the crossing takes 25–40 minutes per seed, so the
// guard runs only when asked, as #30's does:
// `PACE_SEARCHING=1 npx vitest run src/pace/searching.rubedo.test.ts`.
describe.skipIf(!process.env.PACE_SEARCHING)('the searching player’s guard over Rubedo (#62)', () => {
  // Seed 42, run only until the plain player has made the Stone: a searching
  // Stone later than that falls in its current hive or a later one.
  it('makes the first Stone no more than one hive before the plain player on seed 42', () => {
    const plain = runPace({ hours: 150, milestones: MILESTONES, player: PLAYERS.plain, seed: 42 });
    const plainHive = hiveOf(plain, 'the-stone-is-made')!;
    const hours = plain.reached.find((m) => m.id === 'the-stone-is-made')!.hours;
    const searching = runPace({ hours, milestones: MILESTONES, player: PLAYERS.searching, seed: 42 });
    const searchingHive = hiveOf(searching, 'the-stone-is-made') ?? searching.state.swarms + 1;
    expect(searchingHive).toBeGreaterThanOrEqual(plainHive - 1);
  }, 3_600_000);
});
