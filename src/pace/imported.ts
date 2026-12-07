/** The imported start's run (spec 07, Pace runner): the plain player's ladder from a new game carrying a built save's planet time. Reported, never judged. */
import type { GameState } from '../engine/engine';
import { carriedLevels, importedStart, type Imported } from './planets';
import { runPace } from './run';

/** The built save whose planet time the imported start carries (ADR 0017's fixture), from the repository's root. */
export const BUILT_FIXTURE = 'src/save/fixtures/built-v30.save.json';

/** The plain player's run of `hours` on `seed`, from a new game carrying `planetTime`. */
export const runImported = (hours: number, planetTime: GameState['planetTime'], seed: number): Imported => ({
  levels: carriedLevels(planetTime),
  report: runPace(hours, importedStart(planetTime, seed)),
});
