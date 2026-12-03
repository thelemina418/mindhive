import { describe, expect, it } from 'vitest';
import { MILESTONES, PLAYERS } from './registry';
import { openToTheAbyss } from './citrinitas.test-helper';
import { cellsWithin, keyOf, ring } from '../engine/engine';
import { runPace, type PaceReport } from './run';
import { formatReport } from './format';
import { TUNING } from '../engine/catalogue';
import { besideSupernals, citrinitasState, holdingSupernals } from '../engine/abyss.test-helper';
import { budget } from '../test-budget';

describe('the First Spirit milestone', () => {
  const spirit = MILESTONES.find((m) => m.id === 'first-spirit')!;

  it('registers First Spirit beside ♄ unsealed, Abyss reached and Abyss crossed, recorded with its hive', () => {
    expect({ id: spirit.id, label: spirit.label, target: spirit.target, inHive: spirit.inHive }).toEqual({
      id: 'first-spirit',
      label: 'First Spirit',
      target: 'recorded, not tuned',
      inHive: true,
    });
    const ids = MILESTONES.filter((m) => !m.recurs).map((m) => m.id);
    expect(ids.slice(ids.indexOf('unseal-saturn'), ids.indexOf('abyss-crossed') + 1)).toEqual(['unseal-saturn', 'first-spirit', 'abyss-reached', 'binah-lit', 'chokmah-lit', 'abyss-crossed']);
  });

  it('is reached once Spirit forms in the hive, and not before', () => {
    const laid = openToTheAbyss();
    expect(spirit.reached(laid)).toBe(false);
    const meeting = PLAYERS.plain.find((m) => m.id === 'build-meeting')!;
    expect(spirit.reached(meeting.tend(laid, 0))).toBe(true);
  });
});

describe('the recurring Citrinitas milestones (#34)', () => {
  const recurring = MILESTONES.filter((m) => m.recurs);

  it('registers rings 1–3, each planetary shell, ring 4 falling, then each zodiacal shell, recurring in every hive', () => {
    expect(recurring.map((m) => [m.id, m.label])).toEqual([
      ['ring-1-falls', 'Ring 1 falls'],
      ['ring-2-falls', 'Ring 2 falls'],
      ['ring-3-falls', 'Ring 3 falls'],
      ['averse-moon-falls', 'Gamaliel ☽ falls'],
      ['averse-mercury-falls', 'Samael ☿ falls'],
      ['averse-venus-falls', "A'arab Zaraq ♀ falls"],
      ['averse-sun-falls', 'Thagirion ☉ falls'],
      ['averse-mars-falls', 'Golachab ♂ falls'],
      ['averse-jupiter-falls', 'Gamchicoth ♃ falls'],
      ['ring-4-falls', 'Ring 4 falls'],
      ['averse-aries-falls', "Ba'airiron ♈ falls"],
      ['averse-taurus-falls', 'Adimiron ♉ falls'],
      ['averse-gemini-falls', 'Tzalalimiron ♊ falls'],
      ['averse-cancer-falls', 'Shichiriron ♋ falls'],
      ['averse-leo-falls', 'Shalehbiron ♌ falls'],
      ['averse-virgo-falls', 'Tzaphiriron ♍ falls'],
      ['averse-libra-falls', "A'abiriron ♎ falls"],
      ['averse-scorpio-falls', 'Necheshthiron ♏ falls'],
      ['averse-sagittarius-falls', 'Nachashiron ♐ falls'],
      ['averse-capricorn-falls', 'Dagdagiron ♑ falls'],
      ['averse-aquarius-falls', 'Bahimiron ♒ falls'],
      ['averse-pisces-falls', 'Nashimiron ♓ falls'],
    ]);
  });

  it('reaches a ring’s milestone when its fall moves the Goal line on: rings 1–3 in a hive mapping the Supernals, and none once the Abyss is reached', () => {
    const s = citrinitasState();
    const opened = Object.fromEntries(cellsWithin(3).filter((c) => ring(c) > 0).map((c) => [keyOf(c), { kind: 'open' } as const]));
    const toRing3 = PLAYERS.plain
      .find((m) => m.id === 'place-on-joined-cells')!
      .tend({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, ...opened }, conquered: Object.keys(opened) } }, 0);
    const rings = recurring.filter((m) => m.id.startsWith('ring-'));
    expect(rings.map((m) => m.reached(toRing3))).toEqual([true, true, true, false]);
    expect(rings.some((m) => m.reached(openToTheAbyss()))).toBe(false);
  });

  it('reaches an averse shell’s milestone once it falls, whatever the order and whatever the Goal line names (#44)', () => {
    const shells = recurring.filter((m) => m.id.startsWith('averse-')).slice(0, 6);
    const s = citrinitasState();
    const opened = Object.fromEntries(
      [...cellsWithin(3).filter((c) => ring(c) > 0).map(keyOf), s.hive.shells.Sun!].map((k) => [k, { kind: 'open' } as const]),
    );
    const sunDown = PLAYERS.plain
      .find((m) => m.id === 'place-on-joined-cells')!
      .tend({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, ...opened }, conquered: Object.keys(opened) } }, 0);
    expect(shells.map((m) => m.reached(sunDown))).toEqual([false, false, false, true, false, false]);
    expect(shells.some((m) => m.reached(s))).toBe(false);
  });
});

describe('the Supernals’ points milestones (#36)', () => {
  const binah = MILESTONES.find((m) => m.id === 'binah-lit')!;
  const chokmah = MILESTONES.find((m) => m.id === 'chokmah-lit')!;

  it('registers Binah lit and Chokmah lit, once per run, recorded with their hive', () => {
    expect([binah, chokmah].map(({ id, label, target, inHive }) => ({ id, label, target, inHive }))).toEqual([
      { id: 'binah-lit', label: 'Binah lit', target: 'recorded, not tuned', inHive: true },
      { id: 'chokmah-lit', label: 'Chokmah lit', target: 'recorded, not tuned', inHive: true },
    ]);
  });

  it('is reached as the Supernals sanctum absorbs three tenths, then six tenths, of its resistance (#48)', () => {
    const state = PLAYERS.plain.find((m) => m.id === 'build-meeting')!.tend(openToTheAbyss(), 0);
    expect([binah, chokmah].map((m) => m.reached(holdingSupernals(state, 0.25)))).toEqual([false, false]);
    expect([binah, chokmah].map((m) => m.reached(holdingSupernals(state, 0.35)))).toEqual([true, false]);
    expect([binah, chokmah].map((m) => m.reached(holdingSupernals(state, 0.65)))).toEqual([true, true]);
  });

  it('is not reached while the Goal line names an earlier item, so a point lit unseen does not count (#33)', () => {
    // Sol never placed: the Goal line still asks for it as the points light.
    const { state } = besideSupernals();
    expect([binah, chokmah].map((m) => m.reached(holdingSupernals(state, 0.65)))).toEqual([false, false]);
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

/**
 * The credited hours the pins are taken over: the runner's 270h, stopped once
 * the first Stone is made (#63), which every seed does by 254h with the
 * derived tables. Nothing pinned comes after the Stone, and a run is the same
 * up to it however long it was asked to go.
 */
const PINNED_HOURS = 270;
const pinned = (seed: number) => runPace({ hours: PINNED_HOURS, milestones: MILESTONES, player: PLAYERS.plain, seed, until: (s) => s.stonesMade >= 1 });
/** One plain run per seed, shared by the Citrinitas and Rubedo pins. */
const runs = new Map<number, PaceReport>();
const run = (seed: number) => {
  if (!runs.has(seed)) runs.set(seed, pinned(seed));
  return runs.get(seed)!;
};

describe('Citrinitas’s table re-derived with the shells and points (#37), then with the gate and rectification (#48)', () => {
  // docs/build-log.md (#37, #48): the scans against the plain player (ADR 0005).
  it('holds the derived shells’ multiples, the Supernals’ points and multiple, the rectified multiples, and the jelly gate', () => {
    expect(TUNING.resistance.Citrinitas.shells).toEqual({ Moon: 1, Mercury: 1.02, Venus: 1.05, Sun: 1.1, Mars: 1.3, Jupiter: 1.6 });
    expect(TUNING.supernalPoints).toEqual({ Binah: 0.3, Chokmah: 0.6 });
    expect(TUNING.rectified).toEqual({ sign: 1.5, planet: 1.5 });
    expect(TUNING.resistance.Citrinitas.sanctums.Supernals).toBe(60_000);
    expect(TUNING.abyssJelly).toBe(1230);
  });
});

describe('the Citrinitas arc (#30, #31, #37, #48)', () => {
  // docs/build-log.md (#31, #37, #48): the derived Citrinitas table (the Supernals at
  // ×60 000 of ring 4, mapped once 1230 royal jelly (1350 until #89, 1365 until #136) is paid, and the players
  // holding the Abyss while Spirit diverts into it). Credited minutes of ♄
  // unsealed, First Spirit, Abyss reached and Abyss crossed for the plain
  // player, and the hive the Abyss was crossed in.
  const recorded = {
    // Recorded with the gate (#47) and rectification at ×1.5 (#46), and kept by #48's derivation. The Abyss opens
    // once the six planetary shells have fallen, and with every planet rectified by then the hold is 0–5 cycles:
    // seeds 1 and 42 crossed at the tending they reached it.
    // Re-recorded by #89 (auto-targeting in every arc), with the tables re-derived for it (docs/build-log.md 11):
    // ♄ unsealed at 58.3–62.5h, the Abyss crossed at 128.3–140.0h; seed 1 crosses at the tending it reaches it.
    // Re-recorded by #110 (spec 13, the bivouac): the players buy Queen levels in the bivouac, before the founding,
    // so starting honey and the starting kit reach the hive they were bought for, and auto-swarm founds with none
    // bought.
    // Re-recorded by #111 (spec 13): ☿'s Conduit kept in every hive, and auto-swarm buying the Queen row. ♄ unsealed
    // at 62.5–67.5h, the Abyss crossed at 131.7–146.7h; no table retuned (docs/build-log.md, #111).
    // Re-recorded by #117 (spec 14, ☉ from all focus on its own table): seed 1 reaches and crosses the Abyss a cycle
    // sooner, at 145.8h; nothing else moved (docs/build-log.md, #117).
    // Re-recorded by #118 (spec 14, Dignity at k 0.1): seed 5 a cycle sooner throughout, crossing at 139.2h.
    // Re-recorded by #125 (spec 15, paths by contact): ♄ unsealed at 61.7–66.7h, the Abyss crossed at 133.3–153.3h;
    // seed 1 now crosses inside 145h and seed 5 past it, at 153.3h. Not retuned (docs/build-log.md, #125).
    // Re-recorded by #133 (the tables re-derived for paths by contact): ♄ unsealed at 58.3–61.7h, the Abyss crossed
    // at 135.0–142.5h, both inside their targets on every seed (docs/build-log.md, #133).
    // Re-recorded by #135 (☉'s practice, the tables re-derived for it): ♄ unsealed at 58.3–61.7h, the Abyss crossed
    // at 133.3–139.2h; seed 4 crosses in hive 14.
    // Re-recorded by #136 (the hive always has a target; Albedo re-derived, abyssJelly 1 230): ♄ unsealed at
    // 58.3–62.5h, the Abyss crossed at 131.7–143.3h in hive 12 or 13; seed 5 crosses at the tending it reaches it.
    1: { minutes: [3750, 7800, 8400, 8600], hive: 12 },
    4: { minutes: [3700, 7450, 8150, 8400], hive: 13 },
    5: { minutes: [3500, 7200, 7900, 7900], hive: 13 },
    7: { minutes: [3600, 6150, 8200, 8550], hive: 12 },
    42: { minutes: [3750, 7350, 7800, 8450], hive: 12 },
  } as const;

  // Skipped from #110 (spec 13, the bivouac) to #125 (paths by contact), when seed 5 crossed at 153.3h; restored by
  // #133's re-derivation (docs/build-log.md, #133).
  it('records every seed’s crossing inside the spec’s 125–145h (#48)', () => {
    for (const seed of SEEDS) {
      const hours = recorded[seed].minutes[3] / 60;
      expect(hours).toBeGreaterThanOrEqual(125);
      expect(hours).toBeLessThanOrEqual(145);
    }
  });

  // Skipped from #110 (spec 13, the bivouac) to #125 (paths by contact), when seeds 1, 5, 7 and 42 unsealed ♄ at
  // 64.2–66.7h; restored by #133's re-derivation (docs/build-log.md, #133).
  it('records every seed’s ♄ unsealed at about 60h: within 3h', () => {
    for (const seed of SEEDS) expect(Math.abs(recorded[seed].minutes[0] / 60 - 60)).toBeLessThanOrEqual(3);
  });

  it.each(SEEDS)('pins the plain player’s ♄ unsealed, First Spirit, Abyss reached and Abyss crossed on seed %i', (seed) => {
    const report = run(seed);
    // The map's targets, ♄ unsealed at about 60h and the Abyss crossed at about 125–145h, are checked in the tests above.
    const [, , , crossed] = recorded[seed].minutes;
    expect(ARC.map((id) => minuteOf(report, id))).toEqual(recorded[seed].minutes);
    expect(hiveOf(report, 'abyss-crossed')).toBe(crossed === null ? null : recorded[seed].hive);
  }, budget(1_200_000));

  it.each(SEEDS)('records Binah, then Chokmah, lit after the Abyss is reached and before it is crossed, in the crossing hive, on seed %i (#36)', (seed) => {
    const report = run(seed);
    const [reached, binah, chokmah, crossed] = ['abyss-reached', 'binah-lit', 'chokmah-lit', 'abyss-crossed'].map((id) => minuteOf(report, id));
    // A seed that crosses at the tending it reaches the Abyss lights every point at once, and no point is
    // recorded (#48: seeds 1 and 42 then; since #89's re-derived tables, seed 1).
    if (binah == null || chokmah == null) return;
    expect(reached).toBeLessThanOrEqual(binah);
    expect(binah).toBeLessThanOrEqual(chokmah);
    expect(chokmah).toBeLessThanOrEqual(crossed!);
    expect(hiveOf(report, 'binah-lit')).toBe(recorded[seed].hive);
    expect(hiveOf(report, 'chokmah-lit')).toBe(recorded[seed].hive);
  }, budget(1_200_000));

  it.each(SEEDS)('prints every Citrinitas milestone in the report on seed %i, reached or not', (seed) => {
    const lines = formatReport(run(seed));
    for (const label of ['♄ unsealed', 'First Spirit', 'Abyss reached', 'Binah lit', 'Chokmah lit', 'Abyss crossed']) {
      expect(lines.filter((l) => l.startsWith(`  ${label} · `))).toHaveLength(1);
    }
  }, budget(1_200_000));

  it('plays each seed the same way every time, the Citrinitas rules included', () => {
    const again = pinned(1);
    expect(again.reached).toEqual(run(1).reached);
    expect(again.state.hive).toEqual(run(1).state.hive);
  }, budget(1_200_000));
});

describe('the Rubedo milestones with the derived tables (#63)', () => {
  // docs/build-log.md (#63): Black fills at the crossing, in the hive the Abyss fell in; White, Yellow and Red each
  // wait for royal jelly (1950, 2600, 2900 paid in all; Red 3000 until #89, 3070 until #136) and fill in the hive that pays it, so the Stone is made in the
  // hive founded once Red's jelly has been paid, at 237.5–251.7h (about 250h, spec 08, read as 235–265h).
  const RUBEDO = ['abyss-crossed', 'first-rubedo-hive', 'ring-5-reached', 'stone-black', 'stone-white', 'stone-yellow', 'stone-red', 'the-stone-is-made'] as const;
  const recorded = {
    // Re-recorded by #89 (auto-targeting in every arc), with the tables re-derived for it (Red at 3070): the Stone
    // at 237.5–251.7h.
    // Re-recorded by #110 (the bivouac, as above): the Stone at 234.2–250.8h, seed 4 just short of 235h.
    // Re-recorded by #111 (the Conduit kept, auto-swarm's Queen buys): the Stone at 240.8–248.3h.
    // Re-recorded by #117 (spec 14, ☉ from all focus on its own table): the Stone at 240.8–245.8h, every hive kept.
    // Re-recorded by #118 (spec 14, Dignity at k 0.1): the Stone at 240.0–246.7h; seed 7's Yellow 15.8h and a hive sooner.
    // Re-recorded by #125 (spec 15, paths by contact): the Stone at 236.7–268.3h, seed 5 past 265h.
    // Re-recorded by #133 (the tables re-derived for paths by contact): the Stone at 243.3–253.3h.
    // Re-recorded by #135 (☉'s practice, the tables re-derived for it): the Stone at 237.5–252.5h.
    // Re-recorded by #136 (the hive always has a target; Albedo re-derived, abyssJelly 1 230, Red at 2900): the Stone
    // at 251.7–261.7h.
    1: { minutes: [8600, 8650, 8750, 8600, 10850, 13300, 15100, 15100], hives: [12, 13, 13, 12, 15, 18, 20, 20] },
    4: { minutes: [8400, 8450, 8550, 8400, 10300, 13450, 15700, 15700], hives: [13, 14, 14, 13, 16, 19, 21, 21] },
    5: { minutes: [7900, 7950, 8050, 7900, 10050, 12900, 15150, 15150], hives: [13, 14, 14, 13, 16, 19, 21, 21] },
    7: { minutes: [8550, 8600, 8700, 8550, 10600, 14200, 15350, 15350], hives: [12, 13, 13, 12, 15, 19, 20, 20] },
    42: { minutes: [8450, 8500, 8650, 8450, 11550, 14750, 15500, 15500], hives: [12, 13, 13, 12, 16, 19, 20, 20] },
  } as const;

  it('holds the derived Rubedo table: ring 5 at ×2.5 ring 4, the stages, their royal jelly, growth and multiplier', () => {
    expect(TUNING.resistance.Rubedo.rings).toEqual([1_000, 18_000, 40_000, 100_000, 250_000]);
    expect(TUNING.stone).toEqual({ stages: [2e10, 4e10, 8e10, 1.6e11], jelly: [0, 1950, 2600, 2900], multiplier: 10, growth: 2 });
  });

  // Skipped from #125 (spec 15, paths by contact), when seed 5 made the Stone at 268.3h; restored by #133's
  // re-derivation (docs/build-log.md, #133).
  it('records every seed’s Stone at about 250h: 235–265h', () => {
    for (const seed of SEEDS) {
      const hours = recorded[seed].minutes[7] / 60;
      expect(hours).toBeGreaterThanOrEqual(235);
      expect(hours).toBeLessThanOrEqual(265);
    }
  });

  it.each(SEEDS)('pins the plain player’s Rubedo milestones, minutes and hives, on seed %i', (seed) => {
    const report = run(seed);
    expect(RUBEDO.map((id) => minuteOf(report, id))).toEqual(recorded[seed].minutes);
    expect(RUBEDO.map((id) => hiveOf(report, id))).toEqual(recorded[seed].hives);
  }, budget(1_200_000));

  it.each(SEEDS)('prints every Rubedo milestone and the Stones made on seed %i', (seed) => {
    const lines = formatReport(run(seed));
    for (const label of ['First Rubedo hive', 'Ring 5 reached', 'Stone · Black', 'Stone · White', 'Stone · Yellow', 'Stone · Red', 'The Stone is made']) {
      expect(lines.filter((l) => l.startsWith(`  ${label} · `))).toHaveLength(1);
    }
    const stones = lines.find((l) => l.startsWith('Stones made '))!;
    // Each Stone once, numbered from 1, as many as the run made.
    expect(stones.match(/Stone \d+ /g)).toHaveLength(run(seed).state.stonesMade);
  }, budget(1_200_000));
});
