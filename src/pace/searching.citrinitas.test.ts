import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYERS } from './registry';
import { runPace, type PaceReport } from './run';
import { budget } from '../test-budget';

/** The hive a milestone fell in, null when not reached. */
const hiveOf = (report: PaceReport, id: string) => report.reached.find((m) => m.id === id)?.hive ?? null;

// Since #31 the Abyss is crossed at 125–145h, and a searching run that far
// takes 25–40 minutes per seed, so the guard runs only when asked:
// `PACE_SEARCHING=1 npx vitest run src/pace/searching.citrinitas.test.ts`.
// It also runs nightly in CI (.github/workflows/searching-guards.yml, #40).
// docs/build-log.md (#31) records all five seeds from the CLI.
describe.skipIf(!process.env.PACE_SEARCHING)('the searching player’s guard over Citrinitas (#30, #31)', () => {
  // Seed 42, where the two players cross in the same hive (14), run only until
  // the plain player has crossed: a searching crossing later than that falls
  // in its current hive or a later one.
  it('crosses the Abyss no more than one hive before the plain player on seed 42', () => {
    const plain = runPace({ hours: 145, milestones: MILESTONES, player: PLAYERS.plain, seed: 42 });
    const plainHive = hiveOf(plain, 'abyss-crossed')!;
    const hours = plain.reached.find((m) => m.id === 'abyss-crossed')!.hours;
    const searching = runPace({ hours, milestones: MILESTONES, player: PLAYERS.searching, seed: 42 });
    const searchingHive = hiveOf(searching, 'abyss-crossed') ?? searching.state.swarms + 1;
    expect(searchingHive).toBeGreaterThanOrEqual(plainHive - 1);
  }, budget(3_600_000));
});
