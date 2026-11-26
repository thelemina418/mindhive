import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYERS } from './registry';
import { openToTheAbyss } from './citrinitas.test-helper';
import { runPace, type PaceReport } from './run';
import { formatReport } from './format';
import { DEFAULT_HOURS } from './args';

describe('the First Spirit milestone', () => {
  const spirit = MILESTONES.find((m) => m.id === 'first-spirit')!;

  it('registers First Spirit beside ♄ unsealed, Abyss reached and Abyss crossed, recorded with its hive', () => {
    expect({ id: spirit.id, label: spirit.label, target: spirit.target, inHive: spirit.inHive }).toEqual({
      id: 'first-spirit',
      label: 'First Spirit',
      target: 'recorded, not tuned',
      inHive: true,
    });
    const ids = MILESTONES.map((m) => m.id);
    expect(ids.slice(ids.indexOf('unseal-saturn'))).toEqual(['unseal-saturn', 'first-spirit', 'abyss-reached', 'abyss-crossed']);
  });

  it('is reached once Spirit forms in the hive, and not before', () => {
    const laid = openToTheAbyss();
    expect(spirit.reached(laid)).toBe(false);
    const meeting = PLAYERS.plain.find((m) => m.id === 'build-meeting')!;
    expect(spirit.reached(meeting.tend(laid, 0))).toBe(true);
  });
});

const SEEDS = [1, 4, 5, 7, 42] as const;
const ARC = ['unseal-saturn', 'first-spirit', 'abyss-reached', 'abyss-crossed'] as const;

/** The credited minute a milestone was reached at, rounded (credited seconds gather rounding error over 150h); null when not reached. */
const minuteOf = (report: PaceReport, id: string) => {
  const hours = report.reached.find((m) => m.id === id)?.hours;
  return hours === undefined ? null : Math.round(hours * 60);
};
/** The hive a milestone fell in, null when not reached. */
const hiveOf = (report: PaceReport, id: string) => report.reached.find((m) => m.id === id)?.hive ?? null;

describe('the Citrinitas arc over 150h (#30)', () => {
  // docs/build-log.md (#30): recorded against the provisional Citrinitas
  // numbers, which #31 derives. Credited minutes of ♄ unsealed, First Spirit,
  // Abyss reached and Abyss crossed for the plain player, and the hive the
  // Abyss was crossed in.
  const recorded = {
    1: { minutes: [3750, 4050, 4050, 4100], hive: 9 },
    4: { minutes: [3600, 4450, 4450, 4500], hive: 9 },
    5: { minutes: [3450, 4200, 4200, 4300], hive: 9 },
    7: { minutes: [3450, 4550, 4550, 4600], hive: 9 },
    42: { minutes: [3450, 4050, 4050, 4100], hive: 10 },
  } as const;
  const runs = new Map<number, PaceReport>();
  const run = (seed: number) => {
    if (!runs.has(seed)) runs.set(seed, runPace({ hours: DEFAULT_HOURS, milestones: MILESTONES, player: PLAYERS.plain, seed }));
    return runs.get(seed)!;
  };

  it.each(SEEDS)('pins the plain player’s ♄ unsealed, First Spirit, Abyss reached and Abyss crossed on seed %i', (seed) => {
    const report = run(seed);
    expect(ARC.map((id) => minuteOf(report, id))).toEqual(recorded[seed].minutes);
    expect(hiveOf(report, 'abyss-crossed')).toBe(recorded[seed].hive);
  }, 120_000);

  it.each(SEEDS)('prints every Citrinitas milestone in the 150h report on seed %i, reached or not', (seed) => {
    const lines = formatReport(run(seed));
    for (const label of ['♄ unsealed', 'First Spirit', 'Abyss reached', 'Abyss crossed']) {
      expect(lines.filter((l) => l.startsWith(`  ${label} · `))).toHaveLength(1);
    }
  }, 120_000);

  it('plays each seed the same way every time, the Citrinitas rules included', () => {
    const again = runPace({ hours: DEFAULT_HOURS, milestones: MILESTONES, player: PLAYERS.plain, seed: 1 });
    expect(again.reached).toEqual(run(1).reached);
    expect(again.state.hive).toEqual(run(1).state.hive);
  }, 120_000);
});
