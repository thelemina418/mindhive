/**
 * A planet's standing (#154): everything the UI shows about one planet, in
 * one value, so the planet row, the planet Inspector, the Dignity standing
 * modifier and the Begin sheet read it and only format. Every curve and
 * threshold stays behind it. Hours stay raw; the UI rounds them. Pure.
 */
import { dignityPips, nextPipAt, planetDignity } from './dignity';
import { activeHabits, practiceHabit } from './habit-lookups';
import { unsealedPlanets } from './habits';
import type { Planet } from './hive';
import { levelProgress, planetAllowance, type LevelProgress } from './levels';
import { remaining } from './placement';
import { hourPlanet } from './plan';
import { planetRectification, planetRectified } from './rectified';
import type { GameState, Habit } from './state';

/** Where one planet stands in `state`. */
export interface PlanetStanding {
  readonly planet: Planet;
  readonly sealed: boolean;
  /** Its level, credited hours, the hours of its next level, and the share of the way there. */
  readonly progress: LevelProgress;
  /** Its glyph allowance, and how much of it is unplaced. */
  readonly allowance: number;
  readonly remaining: number;
  /** Whether its averse shell has fallen this hive, and the factor that gives (×1 when not). */
  readonly rectified: boolean;
  readonly rectification: number;
  /** Its Dignity this hive: hours, factor, the row's pips filled, and the hours past which the next fills (null once all are). */
  readonly dignity: {
    readonly hours: number;
    readonly factor: number;
    readonly pips: number;
    readonly nextPipAt: number | null;
  };
  /** Whether it is the Hour now, the session's in focus or the plan's (`hourPlanet`). */
  readonly isHour: boolean;
  /**
   * The habit it holds (ADR 0011, 0013), or null; while the current practice
   * is on this planet, that habit, so one archived mid-session still reads
   * until the session ends.
   */
  readonly practice: Habit | null;
  /** Whether that habit is the current practice: the session's in focus, else the plan's (`practiceHabit`). */
  readonly isPractice: boolean;
}

/** Where `planet` stands in `state`: the one query the UI reads to show a planet. */
export function planetStanding(state: GameState, planet: Planet): PlanetStanding {
  const { hours, factor } = planetDignity(state, planet);
  const pips = dignityPips(hours);
  const current = practiceHabit(state);
  const isPractice = current?.planet === planet;
  return {
    planet,
    sealed: !unsealedPlanets(state).includes(planet),
    progress: levelProgress(state, planet),
    allowance: planetAllowance(state, planet),
    remaining: remaining(state, planet),
    rectified: planetRectified(state.hive, planet),
    rectification: planetRectification(state.hive, planet),
    dignity: { hours, factor, pips, nextPipAt: nextPipAt(pips) },
    isHour: hourPlanet(state) === planet,
    practice: (isPractice ? current : activeHabits(state).find((h) => h.planet === planet)) ?? null,
    isPractice,
  };
}
