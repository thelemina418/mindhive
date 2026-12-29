/**
 * The focus session and its end: lengths and the countdown, crediting focus
 * time, away time and the honesty report, and the settled result, which
 * banks a breather. Visible time is trusted; hidden time past the plan (or a
 * long hidden stretch of an untimed session) is held until the player
 * answers the report, and nothing already credited is ever taken back. Pure.
 */
import type { Planet } from './planets';
import { TUNING } from './tuning';
import { habitsUnder } from './habit-lookups';
import { cooledBy } from './second-hive';
import { levelThreshold, planetLevel } from './levels';
import { play } from './play';
import { NONE_AWAY, session, type Away, type GameState, type SessionReport } from './state';

/** The focus session's running time so far, in seconds: its trusted and held hidden time. Zero outside focus. */
export function elapsedSeconds(state: GameState): number {
  const s = state.session;
  return s.mode === 'focus' ? s.trusted + s.provisional.seconds + s.stretch.seconds : 0;
}

/**
 * The focus countdown, in seconds: the planned length (an untimed session's
 * end when it has none) less the session's running time, never below zero.
 * Zero outside focus, and in overrun.
 */
export function remainingSeconds(state: GameState): number {
  const s = state.session;
  if (s.mode !== 'focus') return 0;
  return Math.max(0, (s.minutes ?? TUNING.focusLengths.untimed) * 60 - elapsedSeconds(state));
}

/** Whether a planned focus session's running time has reached its plan. False for an untimed one, and outside focus. */
export function plannedEndReached(state: GameState): boolean {
  const s = state.session;
  return s.mode === 'focus' && s.minutes !== null && elapsedSeconds(state) >= s.minutes * 60;
}

/**
 * The running seconds left until the next end the holding tab announces: a
 * planned focus session's plan (none once reached, while paused, or for an
 * untimed one), or a running breather's length. Null when none is ahead.
 */
export function secondsToAnnouncedEnd(state: GameState): number | null {
  const s = state.session;
  if (s.mode === 'focus') return s.minutes !== null && !s.paused && !plannedEndReached(state) ? s.minutes * 60 - elapsedSeconds(state) : null;
  if (s.mode === 'breather' && state.breather) return Math.max(0, state.breather.length - state.breather.elapsed);
  return null;
}

/** A planned session's running time past its plan, in seconds (overrun); zero before the plan, untimed or outside focus. */
export function pastPlanSeconds(state: GameState): number {
  const s = state.session;
  if (s.mode !== 'focus' || s.minutes === null) return 0;
  return Math.max(0, elapsedSeconds(state) - s.minutes * 60);
}

/**
 * The running time, in seconds, at which the focus session ends by itself: a
 * planned one at its plan, or with Overrun on at the longest session allowed;
 * an untimed one at `TUNING.focusLengths.untimed`. Zero outside focus.
 */
export function endsAfter(state: GameState): number {
  const s = state.session;
  if (s.mode !== 'focus') return 0;
  if (s.minutes === null) return TUNING.focusLengths.untimed * 60;
  return Math.max(s.minutes, state.overrun ? TUNING.focusLengths.max : 0) * 60;
}

/**
 * What Begin focus starts at once: the plan's planet, label (null for none)
 * and minutes (null for untimed), or null while the planet or the length is
 * unset, or its label is not an active habit under the planet.
 */
export function plannedBegin(state: GameState): { planet: Planet; habit: string | null; minutes: number | null } | null {
  const { planet, habit, length } = state.plan;
  if (planet === null || length === null || (habit !== null && !habitsUnder(state, planet).some((h) => h.id === habit))) return null;
  return { planet, habit, minutes: length === 'untimed' ? null : length };
}

/** The breather banked for `credited` seconds: a share of them up to the most, or null under the minimum (TUNING.banking). */
export function bankedFor(credited: number): number | null {
  const b = TUNING.banking;
  if (credited < b.minCredited) return null;
  return Math.round(Math.min(b.maxSeconds, credited * b.share));
}

/**
 * The breather a plan would bank, by the banking rule (`bankedFor`), for a
 * plan of `minutes` (null for untimed) with `elapsed` seconds run so far:
 * `{ banks }` its length in seconds, from the longer of the plan and the time
 * run; or for an untimed plan not yet long enough, `{ after }` the seconds it
 * must run first. Null when a timed plan banks none.
 */
export function plannedBreather(minutes: number | null, elapsed = 0): { banks: number } | { after: number } | null {
  const run = Math.max(minutes ?? 0, 0) * 60;
  const banks = bankedFor(Math.max(run, elapsed));
  if (banks !== null) return { banks };
  return minutes === null ? { after: TUNING.banking.minCredited } : null;
}

/** The breather the focus session under way would bank, from its plan and its trusted time only. Null outside focus. */
export function sessionBreather(state: GameState): { banks: number } | { after: number } | null {
  const s = state.session;
  return s.mode === 'focus' ? plannedBreather(s.minutes, s.trusted) : null;
}

/** Pauses (`paused` true) or resumes a focus session; only focus pauses, and only a running one. */
export function pauseFocus(state: GameState, paused: boolean): GameState {
  const s = state.session;
  if (s.mode !== 'focus' || s.paused === paused) return state;
  return { ...state, session: { ...s, paused } };
}

/** The planet the running session's time levels beside ☉: the one it is given to, or none for ☉ itself. */
export const levelledPlanet = ({ session: { planet } }: Pick<GameState, 'session'>): Planet | null => (planet === 'Sun' ? null : planet);

/** `seconds` of away time on a session that levels `planet` beside ☉ (none for null). */
export const away = (seconds: number, planet: Planet | null): Away => ({ seconds, planets: planet ? { [planet]: seconds } : {} });

/** Two stretches of away time as one, each planet's seconds kept apart. */
export function join(a: Away, b: Away): Away {
  const planets: Partial<Record<Planet, number>> = { ...a.planets };
  for (const [p, seconds] of Object.entries(b.planets) as [Planet, number][]) planets[p] = (planets[p] ?? 0) + seconds;
  return { seconds: a.seconds + b.seconds, planets };
}

/**
 * Credits `seconds` of focus time to `credited` and to ☉, which levels from
 * all credited focus (ADR 0011), and to each other planet its share in
 * `planets`: the seconds given to it. A ☉ share is already in
 * `seconds`, so it is not counted twice. `creditAndPlay` runs the Hero's cooldowns down by it.
 */
export function credit(state: GameState, seconds: number, planets: Away['planets']): GameState {
  const planetTime = { ...state.planetTime };
  if (seconds > 0) planetTime.Sun = (planetTime.Sun ?? 0) + seconds;
  for (const [p, s] of Object.entries(planets) as [Planet, number][]) if (p !== 'Sun') planetTime[p] = (planetTime[p] ?? 0) + s;
  return { ...state, credited: state.credited + seconds, planetTime };
}

/**
 * Plays `seconds` of focus and credits them as `credit` does, split where a
 * planet reaches its next level: each part plays at the planet levels it
 * starts at, so a free level acts from the next played second, and many
 * short calls play as one long one. Each planet's share accrues evenly over
 * the seconds.
 */
export function creditAndPlay(state: GameState, seconds: number, planets: Away['planets']): GameState {
  const crossing = firstCrossing(state, seconds, planets);
  if (crossing === null || crossing >= seconds) return credit(cooledBy(state, play(state, seconds), seconds), seconds, planets);
  const part = (share: number): Away['planets'] => Object.fromEntries(Object.entries(planets).map(([p, s]) => [p, s * share]));
  const share = crossing / seconds;
  const reached = credit(cooledBy(state, play(state, crossing), crossing), crossing, part(share));
  return creditAndPlay(reached, seconds - crossing, part(1 - share));
}

/**
 * The seconds into a credit of `seconds` (with `planets`' shares) at which the
 * first planet reaches its next level, on the whole millisecond `play` counts
 * by, or null if none does within it.
 */
function firstCrossing(state: GameState, seconds: number, planets: Away['planets']): number | null {
  if (!(seconds > 0)) return null;
  const rates: [Planet, number][] = [['Sun', 1], ...(Object.entries(planets) as [Planet, number][]).filter(([p, s]) => p !== 'Sun' && s > 0).map(([p, s]): [Planet, number] => [p, s / seconds])];
  let first: number | null = null;
  for (const [planet, rate] of rates) {
    const time = state.planetTime[planet] ?? 0;
    const at = (levelThreshold(planetLevel(time, planet) + 1, planet) * 3600 - time) / rate;
    if (at < seconds && (first === null || at < first)) first = at;
  }
  return first === null ? null : Math.min(seconds, Math.ceil(first * 1000) / 1000);
}

/** Held time applied as if it had passed visible: credited, each planet its share, and played. */
const applyHeld = (state: GameState, held: Away): GameState => creditAndPlay(state, held.seconds, held.planets);

/**
 * Whether focus time passing now is away time, held rather than credited:
 * the tab is hidden and, in a planned focus session, its running time has
 * reached the plan. An untimed session's hidden time is held in its stretch
 * until the stretch closes (`closeStretch`).
 */
export function holdsAway(state: GameState): boolean {
  if (state.visible) return false;
  const s = state.session;
  return !(s.mode === 'focus' && s.minutes !== null && elapsedSeconds(state) < s.minutes * 60);
}

/** Whether held time goes to the untimed session's current stretch rather than straight to provisional time. */
export const holdsInStretch = (state: GameState): boolean => state.session.mode === 'focus' && state.session.minutes === null;

/**
 * Closes an untimed session's hidden stretch (the tab shown, or the session
 * ending): longer than `TUNING.awayStretch`, all of it joins the provisional
 * time; otherwise it is trusted, as if it had passed visible. Unchanged with
 * no stretch held.
 */
export function closeStretch(state: GameState): GameState {
  const s = state.session;
  const held = s.stretch;
  if (held.seconds <= 0) return state;
  if (held.seconds > TUNING.awayStretch) {
    return { ...state, session: { ...s, provisional: join(s.provisional, held), stretch: NONE_AWAY } };
  }
  const applied = applyHeld({ ...state, session: { ...s, stretch: NONE_AWAY } }, held);
  return { ...applied, session: { ...applied.session, trusted: s.trusted + held.seconds } };
}

/**
 * Ends the focus session at `at`: provisional time becomes the honesty report
 * owed, and the session's result becomes the report. With nothing owed the
 * result is settled at once; otherwise `answerHonesty` settles it. Outside
 * focus it changes nothing.
 */
export function endFocus(ending: GameState, at: number): GameState {
  if (ending.session.mode !== 'focus') return ending;
  const state = closeStretch(ending);
  const s = state.session;
  const owed = s.provisional.seconds > 0 ? s.provisional : null;
  // Begin is refused while honesty is owed, so none is owed from before.
  const honesty = owed && state.honesty ? join(state.honesty, owed) : (owed ?? state.honesty);
  const ended: GameState = { ...state, session: session('tending', at), honesty };
  const report: SessionReport = {
    kind: 'session',
    at,
    ...(s.since === null ? {} : { start: s.since }),
    habit: s.habit,
    planet: s.planet ?? 'Sun',
    credited: s.trusted,
    breather: null,
    ...(s.from ? { from: s.from } : {}),
    ...(s.half ? { half: s.half } : {}),
  };
  return honesty ? { ...ended, report } : settle(ended, report);
}

/**
 * Answers the honesty report: Working credits its time (each planet its
 * share) and plays it; Not working drops all of it. Either way the session's
 * result is then settled.
 */
export function answerHonesty(state: GameState, working: boolean): GameState {
  const owed = state.honesty;
  if (!owed) return state;
  const answered: GameState = { ...(working ? applyHeld(state, owed) : state), honesty: null };
  // Playing the time may have told of the other hive's taking over.
  const r = answered.report;
  if (!r || r.kind !== 'session') return answered;
  return settle(answered, working ? { ...r, credited: r.credited + owed.seconds } : r);
}

/** Settles a session's final result: banks its breather (replacing any held), appends it to the history and shows it as the report. */
function settle(state: GameState, result: SessionReport): GameState {
  const breather = bankedFor(result.credited);
  const { at, start, habit, planet, credited } = result;
  return {
    ...state,
    report: { ...result, breather },
    banked: breather ?? state.banked,
    history: [...state.history, { kind: 'session', at, ...(start === undefined ? {} : { start }), habit, planet, credited }],
  };
}
