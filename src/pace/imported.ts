/**
 * The imported start's run (spec 07 and spec 08, Pace runner): the plain
 * player's ladder from a new game carrying a built save's planet time and
 * deeds, to Choronzon's fall only. Reported, never judged.
 */
import type { ShellId } from '../engine/engine';
import { carriedLevels, importedStart, type Carried, type Imported } from './planets';
import { runPace } from './run';

/** The built save whose planet time and deeds the imported start carries (ADR 0017's fixture), from the repository's root. */
export const BUILT_FIXTURE = 'src/save/fixtures/built-v30.save.json';

/** The shell the imported start's run ends at the fall of (spec 08, Pace runner). */
export const IMPORTED_TO: ShellId = 'choronzon';

/** The plain player's run of `hours` on `seed`, from a new game carrying `saved`'s planet time and deeds, to Choronzon's fall. */
export const runImported = (hours: number, saved: Carried, seed: number): Imported => ({
  levels: carriedLevels(saved.planetTime),
  report: runPace(hours, importedStart(saved, seed), IMPORTED_TO),
});
