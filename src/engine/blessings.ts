/**
 * Blessings (spec 07, The blessings, as revised by #425): each planet's
 * hive-wide effect, always on, `1 + blessings[planet] × level`, × `own` on
 * the step during a focus session of its own habit (ADR 0022). Derived from planet time through
 * `planetLevel`, never stored, so tending, the swarm and an open tab change
 * none. Each rate also carries the achievements held on it (spec 08,
 * `rateFactor`). Every rate `play` reads and every readout showing it reads
 * these, so readouts equal play. Pure.
 */
import { achievementFactor, type DeedsOf, type Rate } from './achievements';
import { levelOf } from './levels';
import { habitById } from './habit-lookups';
import { dreaming, type Dreamer } from './virtues';
import type { Planet } from './planets';
import { TUNING } from './tuning';
import type { GameState } from './state';

/** The rate each planet's blessing acts on, as its Inspector line names it. */
export const BLESSING_EFFECT: Readonly<Record<Planet, Rate>> = {
  Sun: 'warmth',
  Moon: 'breathers',
  Mercury: 'alarm',
  Venus: 'deposits',
  Mars: 'strike',
  Jupiter: 'hatching',
  Saturn: 'wax',
};

/** What a blessing is read from: planet time, and the session running with the habits (absent: none running), and Somnium's pick with the defeats (absent: none picked). */
export type Leveled = Pick<GameState, 'planetTime'> & Partial<Pick<GameState, 'session' | 'habits'>> & Dreamer;

/** The planet whose habit the focus session running is on (ADR 0022), or null: in tending, a breather, or a session on no habit. */
export const ownPlanet = (state: Partial<Pick<GameState, 'session' | 'habits'>>): Planet | null =>
  state.session?.mode === 'focus' && state.habits ? (habitById({ habits: state.habits }, state.session.habit)?.planet ?? null) : null;

/** What a step on `planet` counts for now: `somnium` where Somnium picks it (spec 06, The spheres' virtues: in a breather, and under Tav in an attempt's first session), else `own` during a focus session of its habit (ADR 0022), else 1. */
export const ownFactor = (state: Partial<Pick<GameState, 'session' | 'habits'>> & Dreamer, planet: Planet): number =>
  dreaming(state).includes(planet) ? TUNING.somnium : ownPlanet(state) === planet ? TUNING.own : 1;

/** `planet`'s blessing now: `1 + blessings[planet] × level`, the step × `own` in its own habit's session, × `somnium` in a breather where Somnium picks it. */
export const blessing = (state: Leveled, planet: Planet): number => 1 + TUNING.blessings[planet] * ownFactor(state, planet) * levelOf(state, planet);

/** `planet`'s blessing in a breather where Somnium picks it (spec 06, The spheres' virtues): the step × `somnium`. */
export const somniumBlessing = (state: Leveled, planet: Planet): number => 1 + TUNING.blessings[planet] * TUNING.somnium * levelOf(state, planet);

/** What the state the rates are read from holds: planet time, the session running, the defeats and the built save's deeds. */
export type Blessed = Leveled & DeedsOf;

/** What `planet`'s rate is multiplied by now: its blessing × the achievements held on that rate (spec 08). */
export const rateFactor = (state: Blessed, planet: Planet): number => blessing(state, planet) * achievementFactor(state, BLESSING_EFFECT[planet]);

/** The breather's rate: the hive plays × `TUNING.breather`, the same every breather (#425; it was ☽'s). */
export const breatherRate = (_state?: unknown): number => TUNING.breather;

/** Her husks' pace against the hive's played seconds (spec 07, ☽'s blessing as revised): ÷ ☽'s factor, with Corona's and Examen's, during a breather; 1 otherwise. */
export const huskPace = (state: Blessed & Pick<GameState, 'session'>): number => (state.session.mode === 'breather' ? 1 / rateFactor(state, 'Moon') : 1);

/** What the warmth lost across each held cell is divided by now: ☉'s factor (spec 07, as revised). */
export const warmthKept = (state: Blessed): number => rateFactor(state, 'Sun');

/** The cells a step of her alarm needs now: ☿'s factor (spec 07, as revised). */
export const alarmStep = (state: Blessed): number => rateFactor(state, 'Mercury');

/** What her recovery is divided by now: Apertum's alone, since ☿ left it (#425). */
export const recoveryDivided = (state: DeedsOf): number => achievementFactor(state, 'expansion');

/** What the blessings and achievements make of the honey workers make: Iterum's on every cell, ♀'s on a deposit's (yield ×4 and ×8). */
export interface Harvesting {
  readonly harvest: number;
  readonly deposits: number;
  /** The comb levels more every comb gives honey at (Tzaddi's in a breather, spec 06, The paths' virtues): none when absent. */
  readonly richer?: number;
}

/** The harvest's factors now: the achievements held on honey each worker makes (Iterum's; ☉'s blessing left it for warmth, #425), and ♀'s on deposits. */
export const harvesting = (state: Blessed): Harvesting => ({ harvest: achievementFactor(state, 'harvest'), deposits: rateFactor(state, 'Venus') });
