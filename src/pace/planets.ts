/**
 * The planets in the pace report (spec 07, Pace runner): each option granted
 * with its credited time and the shell attempted, the longest gap between
 * options through Gha'agsheblah's fall, each blessing at each shell's fall,
 * the options used, and the imported start. Pure, but for the run itself.
 */
import { bees, blessing, grantName, initialState, levelOf, levelThreshold, PLANET_SYMBOL, PLANETS, type GameState, type Grant, type Planet, type ShellId } from '../engine/engine';
import { TUNING } from '../engine/tuning';
import type { Gap, Point } from './gaps';
import type { PaceReport } from './run';

/** The longest gap between options allowed through Gha'agsheblah's fall, in credited hours (spec 07, Pace targets: at least every 10–15). */
export const MAX_OPTION_GAP_HOURS = 15;

/** The shell the ladder ends at; its fall closes the options' gaps. */
const LAST: ShellId = 'ghagsheblah';

/** An option as the run granted it: its row, the credited hour its planet reached the level, and the shell attempted then. */
export interface Granted {
  readonly planet: Planet;
  readonly level: number;
  readonly grant: Grant;
  readonly hours: number;
  readonly shell: ShellId;
}

/** A shell's first fall: its credited hour, each planet's blessing in Tree order, and the nurses standing. */
export interface Fell {
  readonly shell: ShellId;
  readonly hours: number;
  readonly blessings: readonly { readonly planet: Planet; readonly factor: number }[];
  readonly nurses: number;
}

/**
 * The options `after` holds that `before` didn't, each timed to the credited
 * second its planet crossed the level. Between the two only one session was
 * played, so the planet's time and the credited time ran together.
 */
export function grantedBetween(before: GameState, after: GameState): Granted[] {
  return TUNING.options
    .filter((o) => levelOf(before, o.planet) < o.level && levelOf(after, o.planet) >= o.level)
    .map((o) => {
      const past = (after.planetTime[o.planet] ?? 0) - levelThreshold(o.level, o.planet) * 3600;
      return { planet: o.planet, level: o.level, grant: o.grant, hours: (after.credited - past) / 3600, shell: before.ladder.shell };
    })
    .sort((a, b) => a.hours - b.hours);
}

/** `state` at its shell's fall, as `Fell` keeps it. */
export const fellAt = (state: GameState, shell: ShellId): Fell => ({
  shell,
  hours: state.credited / 3600,
  blessings: PLANETS.map((planet) => ({ planet, factor: blessing(state, planet) })),
  nurses: bees(state).nurses,
});

/** `♂ spur`. */
export const optionLabel = (o: Pick<Granted, 'planet' | 'grant'>): string => `${PLANET_SYMBOL[o.planet]} ${grantName(o.grant)}`;

/** Where the options' gaps end: Gha'agsheblah's fall, or the run's end before it. */
const closing = (report: PaceReport): Point => {
  const fall = report.reached.find((m) => m.id === `${LAST}-falls`);
  return fall ? { label: fall.label, hours: fall.hours } : { label: 'end of run', hours: report.credited };
};

/** The longest stretch from the start, through each option granted, to Gha'agsheblah's fall (or the run's end before it). */
export function longestOptionGap(report: PaceReport): Gap {
  const end = closing(report);
  const points: Point[] = [{ label: 'start', hours: 0 }, ...report.options.filter((o) => o.hours <= end.hours).map((o) => ({ label: optionLabel(o), hours: o.hours })), end];
  let longest: Gap = { from: points[0]!, to: points[1]! };
  for (const [i, to] of points.entries()) {
    const from = points[i - 1];
    if (from && to.hours - from.hours > longest.to.hours - longest.from.hours) longest = { from, to };
  }
  return longest;
}

export const gapHours = (g: Gap): number => g.to.hours - g.from.hours;

/** Whether the run reached Gha'agsheblah's fall, so the options it granted are judged used or not. */
const laddered = (report: PaceReport): boolean => report.reached.some((m) => m.id === `${LAST}-falls`);

/** The kinds and the caste the run granted and never used: a kind never deployed, the nurse with none standing at any fall. Judged only once the ladder is run. */
export function neverUsed(report: PaceReport): string[] {
  if (!laddered(report)) return [];
  const out: string[] = [];
  for (const { grant } of report.options) {
    if (grant.type === 'kind' && report.attempts.every((a) => a.deployed[grant.kind] === 0)) out.push(grant.kind);
    if (grant.type === 'caste' && report.fell.every((f) => f.nurses === 0)) out.push(grant.caste);
  }
  return out;
}

/** Each target the planets' lines missed, in words. */
export function planetsMissed(report: PaceReport): string[] {
  const out: string[] = [];
  const gap = longestOptionGap(report);
  if (gapHours(gap) > MAX_OPTION_GAP_HOURS) {
    out.push(`the longest gap between options is ${gapHours(gap).toFixed(1)}h, over ${MAX_OPTION_GAP_HOURS}h: ${gap.from.label} (${gap.from.hours.toFixed(1)}h) → ${gap.to.label} (${gap.to.hours.toFixed(1)}h)`);
  }
  for (const name of neverUsed(report)) out.push(name === 'nurse' ? 'the nurse was granted and no nurse stood at any fall' : `the ${name} was granted and never deployed`);
  return out;
}

/** A planet's level as the imported start carries it. */
export interface CarriedLevel {
  readonly planet: Planet;
  readonly level: number;
}

/** The imported start (spec 07, Pace runner): the levels it carried, and the plain player's run from them. Reported, never judged. */
export interface Imported {
  readonly levels: readonly CarriedLevel[];
  readonly report: PaceReport;
}

/** What the imported start carries from a built save: its planet time and its deeds (spec 07 and spec 08, Pace runner). */
export type Carried = Pick<GameState, 'planetTime' | 'deeds'>;

/** A new game on `seed` carrying `saved`'s planet time and deeds (the built-v30 fixture's), both its carried plates already seen: the imported start. */
export const importedStart = ({ planetTime, deeds }: Carried, seed: number): GameState => ({ ...initialState(seed), planetTime, deeds, carried: 'seen', carriedDeeds: 'seen' });

/** The planets `planetTime` holds a level on, in Tree order. */
export const carriedLevels = (planetTime: GameState['planetTime']): CarriedLevel[] =>
  PLANETS.map((planet) => ({ planet, level: levelOf({ planetTime }, planet) })).filter((l) => l.level > 0);
