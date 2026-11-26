import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYERS } from './registry';
import { runPace, type PaceReport } from './run';

/** The hive a milestone fell in, null when not reached. */
const hiveOf = (report: PaceReport, id: string) => report.reached.find((m) => m.id === id)?.hive ?? null;

describe('the searching player’s guard over Citrinitas (#30)', () => {
  // Searching 150h costs minutes per seed, so the guard runs on seed 4, where
  // the two players' crossings are closest (hive 8 against 9), and only until
  // the plain player has crossed: a searching crossing later than that falls
  // in its current hive or a later one. docs/build-log.md records all five.
  it('crosses the Abyss no more than one hive before the plain player on seed 4', () => {
    const plain = runPace({ hours: 80, milestones: MILESTONES, player: PLAYERS.plain, seed: 4 });
    const plainHive = hiveOf(plain, 'abyss-crossed')!;
    const hours = plain.reached.find((m) => m.id === 'abyss-crossed')!.hours;
    const searching = runPace({ hours, milestones: MILESTONES, player: PLAYERS.searching, seed: 4 });
    const searchingHive = hiveOf(searching, 'abyss-crossed') ?? searching.state.swarms + 1;
    expect(searchingHive).toBeGreaterThanOrEqual(plainHive - 1);
  }, 600_000);
});
