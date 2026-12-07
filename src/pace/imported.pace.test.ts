import { describe, expect, it } from 'vitest';
import { importedLines } from './format-planets';
import { IMPORTED_TO, runImported } from './imported';
import { LADDER_HOURS } from './run';
import { importBuilt } from '../save/built-import';
import { BUILT_V30 } from '../save/store.test-helper';

// Its own file, so the pace set runs it beside the ladder's seed 0 (`run.pace.test.ts`).
describe('the imported start (spec 07 and spec 08, Pace runner)', () => {
  const began = performance.now();
  const imported = runImported(LADDER_HOURS, importBuilt(JSON.parse(BUILT_V30)), 0);
  // Its lines in the log, so a pace run in CI shows them.
  console.log(importedLines(imported).join('\n'));
  console.log(`The imported start to ${imported.report.credited.toFixed(1)}h credited took ${((performance.now() - began) / 60_000).toFixed(1)} minutes`);

  it('carries the built-v30 fixture’s planet time and deeds: Examen and Apertum held from its start', () => {
    expect(imported.levels.length).toBeGreaterThan(0);
    expect(imported.report.achievements.slice(0, 2)).toEqual([
      { id: 'examen', hours: 0 },
      { id: 'apertum', hours: 0 },
    ]);
  });

  it('runs to Choronzon’s fall and no further, reported and never judged', () => {
    expect(imported.report.reached.at(-1)?.id).toBe(`${IMPORTED_TO}-falls`);
  });
});
