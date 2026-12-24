/**
 * The imported start's run (spec 07 and spec 08, Pace runner): the plain
 * player's ladder from a new game carrying a built save's planet time and
 * deeds, to Choronzon's fall only, and its lines in the report. Reported,
 * never judged.
 */
import { ACHIEVEMENT_NAME, initialState, levelOf, PLANET_SYMBOL, PLANETS, shellById, type GameState, type Planet, type ShellId } from '../engine/engine';
import { runPace, type PaceReport } from './run';
import { clock } from './targets';

/** The built save whose planet time and deeds the imported start carries (ADR 0017's fixture), from the repository's root. */
export const BUILT_FIXTURE = 'src/save/fixtures/built-v30.save.json';

/** The shell the imported start's run ends at the fall of (spec 08, Pace runner). */
export const IMPORTED_TO: ShellId = 'choronzon';

/** A planet's level as the imported start carries it. */
export interface CarriedLevel {
  readonly planet: Planet;
  readonly level: number;
}

/** The imported start: the levels it carried, and the plain player's run from them. */
export interface Imported {
  readonly levels: readonly CarriedLevel[];
  readonly report: PaceReport;
}

/** What the imported start carries from a built save: its planet time and its deeds. */
export type Carried = Pick<GameState, 'planetTime' | 'deeds'>;

/** A new game on `seed` carrying `saved`'s planet time and deeds (the built-v30 fixture's), both its carried plates already seen: the imported start. */
export const importedStart = ({ planetTime, deeds }: Carried, seed: number): GameState => ({ ...initialState(seed), planetTime, deeds, carried: 'seen', carriedDeeds: 'seen' });

/** The planets `planetTime` holds a level on, in Tree order. */
export const carriedLevels = (planetTime: GameState['planetTime']): CarriedLevel[] =>
  PLANETS.map((planet) => ({ planet, level: levelOf({ planetTime }, planet) })).filter((l) => l.level > 0);

/** The plain player's run of `hours` on `seed`, from a new game carrying `saved`'s planet time and deeds, to Choronzon's fall. */
export const runImported = (hours: number, saved: Carried, seed: number): Imported => ({
  levels: carriedLevels(saved.planetTime),
  report: runPace(hours, importedStart(saved, seed), IMPORTED_TO),
});

/** Each shell's fall in `report`, in the order reached. */
const falls = (report: PaceReport) => report.reached.filter((m) => m.id.endsWith('-falls'));

/** The imported start: the levels it carried, the achievements it held and when, then each shell's fall, cumulative and its own. */
export function importedLines({ levels, report }: Imported): string[] {
  const carried = levels.map((l) => `${PLANET_SYMBOL[l.planet]} ${l.level}`).join(' · ');
  const held = report.achievements.map((a) => `${ACHIEVEMENT_NAME[a.id]} ${clock(a.hours)}`).join(' · ');
  const lines = [
    `Imported start, the built-v30 fixture’s planet time and deeds, to Choronzon’s fall (reported, not judged) · ${carried === '' ? 'no levels' : carried}`,
    `  Achievements held, each first held at · ${held === '' ? 'none' : held}`,
  ];
  let previous = 0;
  for (const fall of falls(report)) {
    lines.push(`  ${clock(fall.hours)}  ${fall.label}, its own ${clock(fall.hours - previous)}`);
    previous = fall.hours;
  }
  return lines;
}

/** One grid row's imported start: each shell's fall, or `—` when it wasn't run. */
export function importedCell(imported: Imported | undefined): string {
  if (imported === undefined) return '—';
  const all = falls(imported.report).map((m) => `${shellById(m.id.replace(/-falls$/, '') as ShellId).name} ${clock(m.hours)}`);
  return all.length === 0 ? 'none' : all.join(' · ');
}
