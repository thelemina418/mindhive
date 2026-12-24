import { describe, expect, it } from 'vitest';
import { formatGrid, formatReport } from './format';
import { carriedLevels, importedStart } from './imported';
import { achievementsHeld } from '../engine/engine';
import { importBuilt } from '../save/built-import';
import { BUILT_V30 } from '../save/store.test-helper';
import { at, report } from './report.test-helper';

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

describe('the nurses at each fall and the imported start in the report', () => {
  const run = report({ credited: 60, reached: [...report().reached, at('lilith-falls', 3), at('ghagsheblah-falls', 60)], fell: [{ shell: 'lilith', nurses: 0 }, { shell: 'ghagsheblah', nurses: 14 }] });

  it('counts the nurses at each fall', () => {
    expect(formatReport(run, 0)).toContain("Nurses at each fall · Lilith 0 · Gha'agsheblah 14");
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

describe('the grid’s last columns', () => {
  it('give the nurses at the last fall and the imported start’s falls', () => {
    const run = report({ fell: [{ shell: 'lilith', nurses: 0 }, { shell: 'ghagsheblah', nurses: 9 }] });
    const imported = { levels: [], report: report({ reached: [...report().reached, at('lilith-falls', 4)] }) };
    const [head, , row] = formatGrid([{ seed: 0, report: run, imported }]);
    const cells = (line: string) => line.split(' | ').slice(-2);
    expect(cells(head!)).toEqual(['Nurses at the last fall', 'Imported start, falls (reported) |']);
    expect(cells(row!)).toEqual(['9', 'Propylaia 1:00:00 · Lilith 4:00:00 |']);
  });
});
