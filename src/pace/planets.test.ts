import { describe, expect, it } from 'vitest';
import { formatGrid, formatReport } from './format';
import { carriedLevels, grantedBetween, importedStart, longestOptionGap, type Fell, type Granted } from './planets';
import { acted, habited } from '../engine/cadence.test-helper';
import { achievementsHeld, advanceTo, NO_KINDS } from '../engine/engine';
import { importBuilt } from '../save/built-import';
import { BUILT_V30 } from '../save/store.test-helper';
import { missed } from './targets';
import { at, attempt, report } from './report.test-helper';
import type { PaceReport } from './run';

/** An option granted at `hours` credited, on `shell`'s attempt. */
const granted = (planet: Granted['planet'], level: number, grant: Granted['grant'], hours: number, shell: Granted['shell'] = 'gamaliel'): Granted => ({ planet, level, grant, hours, shell });
/** ♀'s level 2 grants the nectary, here early, at 3.5h. */
const early = granted('Venus', 2, { type: 'kind', kind: 'nectary' }, 3.5);
const sun3 = granted('Sun', 3, { type: 'propolis', propolis: 1 }, 5.5);
/** ♃'s level 3 grants an measure of propolis (#340: no longer the nurse). */
const jupiter3 = granted('Jupiter', 3, { type: 'propolis', propolis: 1 }, 21, 'aarab-zaraq');

/** A shell's fall at `hours`, every planet's blessing ×1 but ☉'s ×1.06 and ♄'s ×1.05. */
const fell = (shell: Fell['shell'], hours: number, nurses = 0): Fell => ({
  shell,
  hours,
  nurses,
  blessings: (['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'] as const).map((planet) => ({ planet, factor: planet === 'Sun' ? 1.06 : planet === 'Saturn' ? 1.05 : 1 })),
});

/** A run through Gha'agsheblah's fall at 60h: the whole ladder, so options used are judged. */
const ladder = (over: Partial<PaceReport> = {}): PaceReport =>
  report({ credited: 60, reached: [...report().reached, at('lilith-falls', 3), at('ghagsheblah-falls', 60, 1)], attempts: [attempt(), attempt({ shell: 'ghagsheblah', from: 3, to: 60 })], ...over });

describe('the longest gap between options (spec 07, Pace targets)', () => {
  it('runs from the start, through each option, to Gha’agsheblah’s fall, or the run’s end before it', () => {
    expect(longestOptionGap(report({ credited: 30, options: [early, sun3, jupiter3] }))).toEqual({ from: { label: '☉ propolis +1', hours: 5.5 }, to: { label: '♃ propolis +1', hours: 21 } });
    expect(longestOptionGap(ladder({ options: [early, jupiter3] }))).toEqual({ from: { label: '♃ propolis +1', hours: 21 }, to: { label: "Gha'agsheblah falls", hours: 60 } });
    expect(longestOptionGap(report({ credited: 3 }))).toEqual({ from: { label: 'start', hours: 0 }, to: { label: 'end of run', hours: 3 } });
  });

  it('leaves out an option granted after Gha’agsheblah’s fall', () => {
    const late = granted('Saturn', 5, { type: 'propolis', propolis: 1 }, 62);
    expect(longestOptionGap(ladder({ options: [early, jupiter3, late] })).to).toEqual({ label: "Gha'agsheblah falls", hours: 60 });
  });

  it('is a target of at most 15 hours', () => {
    expect(missed(report({ credited: 15 })).filter((m) => m.includes('between options'))).toEqual([]);
    expect(missed(report({ credited: 20, options: [early] }))).toContain('the longest gap between options is 16.5h, over 15h: ♀ nectary (3.5h) → end of run (20.0h)');
  });
});

describe('options used (spec 07, Pace runner)', () => {
  it('names each kind granted but never deployed, once the ladder is run', () => {
    const run = (nectaries: number) =>
      ladder({
        options: [early, jupiter3],
        attempts: [attempt(), attempt({ shell: 'ghagsheblah', from: 3, to: 60, deployed: { ...NO_KINDS, nectary: nectaries } })],
        fell: [fell('lilith', 3), fell('ghagsheblah', 60)],
      });
    expect(missed(run(0)).filter((m) => m.includes('granted'))).toEqual(['the nectary was granted and never deployed']);
    expect(missed(run(2)).filter((m) => m.includes('granted'))).toEqual([]);
  });

  it('judges no option not granted, and none on a run that ended before Gha’agsheblah fell', () => {
    expect(missed(ladder({ fell: [fell('ghagsheblah', 60)] })).filter((m) => m.includes('granted'))).toEqual([]);
    expect(missed(report({ options: [early] }))).toEqual([]);
  });
});

describe('the report’s planet lines', () => {
  const run = ladder({
    options: [early, sun3, jupiter3],
    attempts: [attempt(), attempt({ shell: 'ghagsheblah', from: 3, to: 60, deployed: { ...NO_KINDS, nectary: 3 } })],
    fell: [fell('lilith', 3), fell('ghagsheblah', 60, 14)],
  });
  const lines = formatReport(run, 0);

  it('lists each option granted with its credited time and the shell attempted, and the longest gap', () => {
    expect(lines).toEqual(
      expect.arrayContaining([
        'Options granted, credited time and the shell attempted',
        '  3:30:00  ♀ Venus level 2 · nectary · Gamaliel',
        '  5:30:00  ☉ Sun level 3 · propolis +1 · Gamaliel',
        "  21:00:00  ♃ Jupiter level 3 · propolis +1 · A'arab Zaraq",
        "Longest gap between options, through Gha'agsheblah's fall · 39.0h · ♃ propolis +1 (21.0h) → Gha'agsheblah falls (60.0h) (target at most 15h) ✗",
      ]),
    );
  });

  it('prints each planet’s blessing at each shell’s fall', () => {
    expect(lines).toEqual(expect.arrayContaining(['Blessings at each fall', '  Lilith · ♄ ×1.05 · ♃ ×1.00 · ♂ ×1.00 · ☉ ×1.06 · ♀ ×1.00 · ☿ ×1.00 · ☽ ×1.00']));
  });

  it('counts each new kind’s deployments each attempt and the nurses at each fall, and names an option never used', () => {
    expect(lines).toEqual(
      expect.arrayContaining([
        'Options used (target: each kind granted, used)',
        '  Nectaries deployed, each attempt · 0 · 3',
        "  Nurses at each fall · Lilith 0 · Gha'agsheblah 14",
        'Options never used, for the author to cut or change · none.',
      ]),
    );
    const idle = formatReport(ladder({ options: [early], fell: [fell('ghagsheblah', 60)] }), 0);
    expect(idle).toContain('Options never used, for the author to cut or change · nectary ✗');
  });

  it('prints the imported start’s carried levels and each fall, never judged', () => {
    const imported = {
      levels: [
        { planet: 'Saturn' as const, level: 7 },
        { planet: 'Sun' as const, level: 11 },
      ],
      report: report({ credited: 70, reached: [...report().reached, at('lilith-falls', 4)], achievements: [{ id: 'examen', hours: 0 }] }),
    };
    const out = formatReport(report(), 0, imported);
    expect(out).toEqual(
      expect.arrayContaining([
        'Imported start, the built-v30 fixture’s planet time and deeds, to Choronzon’s fall (reported, not judged) · ♄ 7 · ☉ 11',
        '  Achievements held, each first held at · Examen 0:00:00',
        '  1:00:00  Propylaia falls, its own 1:00:00',
        '  4:00:00  Lilith falls, its own 3:00:00',
      ]),
    );
    expect(out.filter((l) => l.includes('Gamaliel falls'))).toEqual([]);
    expect(out.at(-1)).toBe('Every target met.');
  });
});

describe('the grid’s planet columns', () => {
  it('give the options’ times, the longest gap, the blessings at the last fall, the options used and the imported start’s falls', () => {
    const run = ladder({
      options: [early, sun3],
      attempts: [attempt(), attempt({ shell: 'ghagsheblah', from: 3, to: 60, deployed: { ...NO_KINDS, nectary: 1 } })],
      fell: [fell('lilith', 3), fell('ghagsheblah', 60, 9)],
    });
    const imported = { levels: [], report: report({ reached: [...report().reached, at('lilith-falls', 4)] }) };
    const [head, , row] = formatGrid([{ seed: 0, report: run, imported }]);
    const cells = (line: string) => line.split(' | ').slice(-5);
    expect(cells(head!)).toEqual([
      'Options granted (credited)',
      'Longest gap between options (at most 15h)',
      'Blessings at the last fall',
      'Options used: nectaries deployed · nurses at the last fall (each kind granted, used)',
      'Imported start, falls (reported) |',
    ]);
    expect(cells(row!)).toEqual(['♀ nectary 3.5h · ☉ propolis +1 5.5h', '54.5h ✗', '♄ ×1.05 · ♃ ×1.00 · ♂ ×1.00 · ☉ ×1.06 · ♀ ×1.00 · ☿ ×1.00 · ☽ ×1.00', '1 · 9', 'Propylaia 1:00:00 · Lilith 4:00:00 |']);
  });
});

describe('the options a session granted (spec 07, Pace runner)', () => {
  it('are each timed to the credited second its planet crossed the level, on the shell attempted', () => {
    // ♀ a minute short of level 2 (1.5h), two credited hours in: a 10-minute session on Singing (h3) crosses it a minute in.
    const sung = acted(habited(), { type: 'createHabit', name: 'Singing', planet: 'Venus', at: 0 });
    const before = { ...sung, credited: 7200, planetTime: { Sun: 7200, Venus: 5340 } };
    const after = advanceTo(acted(before, { type: 'beginFocus', habit: 'h3', minutes: null, at: 0 }), 600_000);
    expect(grantedBetween(before, after)).toEqual([{ planet: 'Venus', level: 2, grant: { type: 'kind', kind: 'nectary' }, hours: 7260 / 3600, shell: 'lilith' }]);
    expect(grantedBetween(after, after)).toEqual([]);
  });
});

describe('the imported start (spec 07, Pace runner)', () => {
  it('is a new game carrying the built-v30 fixture’s planet time and deeds, its plates seen, and reports the levels carried', () => {
    const built = importBuilt(JSON.parse(BUILT_V30));
    const { planetTime } = built;
    const start = importedStart(built, 3);
    expect(start.planetTime).toEqual(planetTime);
    expect([start.credited, start.carried, start.carriedDeeds, start.habits]).toEqual([0, 'seen', 'seen', []]);
    // Spec 08, Pace runner: the imported start reads the fixture's deeds as well, so its achievements play.
    expect(start.deeds).toEqual(built.deeds);
    expect(achievementsHeld(start)).toEqual(['examen', 'apertum']);
    expect(carriedLevels(planetTime)).toEqual([
      { planet: 'Saturn', level: 7 },
      { planet: 'Sun', level: 11 },
      { planet: 'Moon', level: 12 },
    ]);
  });
});
